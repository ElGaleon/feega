import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Framework } from '@feega/dev-run/run-plan';
import { createVariant, writeAgentOverride, writeOverride } from '../../../packages/source-map/src/variants-store';
import type { TasteEntry } from '../memory/taste-text';
import { pageVariants } from './page-variants';

const roots: string[] = [];

async function setup(write = vi.fn(async () => ({ ok: true as const }))) {
  const root = mkdtempSync(join(tmpdir(), 'taste-variants-'));
  roots.push(root);
  mkdirSync(dirname(join(root, 'hero.txt')), { recursive: true });
  writeFileSync(join(root, 'hero.txt'), 'base');
  const taste = vi.fn<(entry: TasteEntry) => void>();
  const variants = pageVariants({ root: () => root, upstream: () => null, supported: () => Framework.Vite !== undefined, proxy: async () => ({ url: 'http://x', close: () => undefined }), write: write as never, taste });
  const made = await createVariant(root, { name: 'Centered hero', routes: ['/'] });
  await writeAgentOverride(root, made.id, 'hero.txt', 'agent');

  return { root, variants, made, taste };
}

afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

describe('what the choice of a version teaches Feega', () => {
  it('records a used version as chosen, with the files the person changed by hand', async () => {
    const { root, variants, made, taste } = await setup();
    await writeOverride(root, made.id, 'hero.txt', 'agent and a person');

    await variants.apply(made.id);

    expect(taste).toHaveBeenCalledWith(expect.objectContaining({ page: '/', idea: 'Centered hero', verdict: 'chosen', edited: ['hero.txt'] }));
  });

  it('records a removed version as left', async () => {
    const { variants, made, taste } = await setup();

    await variants.discard(made.id);

    expect(taste).toHaveBeenCalledWith(expect.objectContaining({ idea: 'Centered hero', verdict: 'left' }));
  });

  it('records a version asked for again', async () => {
    const { variants, made, taste } = await setup();

    await variants.again(made.id);

    expect(taste).toHaveBeenCalledWith(expect.objectContaining({ verdict: 'asked again' }));
  });

  it('records nothing when the version could not be put in the code', async () => {
    const { variants, made, taste } = await setup(vi.fn(async () => ({ ok: false as const, reason: 'busy' })) as never);

    await variants.apply(made.id);

    expect(taste).not.toHaveBeenCalled();
  });
});
