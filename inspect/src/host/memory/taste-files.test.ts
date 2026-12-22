import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Verdict } from '../../memory/taste-text';
import { recordTaste, tasteFor } from './taste-files';

const roots: string[] = [];
const project = () => {
  const root = mkdtempSync(join(tmpdir(), 'taste-'));
  roots.push(root);

  return root;
};
const entry = { date: '2026-12-22', page: '/', idea: 'Bold hero', verdict: Verdict.Left, edited: [] };

afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

describe('what Feega remembers of the versions a person picks', () => {
  it('adds one line per decision to .feega/taste.md, a file the person can read and edit', async () => {
    const root = project();

    await recordTaste(root, entry);
    await recordTaste(root, { ...entry, idea: 'Centered hero', verdict: Verdict.Chosen, edited: ['headline'] });

    expect(readFileSync(join(root, '.feega/taste.md'), 'utf8')).toBe('- 2026-12-22 · / · Bold hero · left\n- 2026-12-22 · / · Centered hero · chosen · changed by hand: headline\n');
  });

  it('says it is the first time only once', async () => {
    const root = project();

    expect((await recordTaste(root, entry)).first).toBe(true);
    expect((await recordTaste(root, entry)).first).toBe(false);
  });

  it('keeps a line the person wrote by hand and starts on a fresh line', async () => {
    const root = project();
    await recordTaste(root, entry);
    writeFileSync(join(root, '.feega/taste.md'), '- I never like gradients');

    await recordTaste(root, entry);

    expect(readFileSync(join(root, '.feega/taste.md'), 'utf8')).toBe('- I never like gradients\n- 2026-12-22 · / · Bold hero · left\n');
  });

  it('reads back nothing before the first decision, and the decisions after', async () => {
    const root = project();
    expect(await tasteFor(root)).toBeNull();

    await recordTaste(root, entry);

    expect(await tasteFor(root)).toContain('Bold hero · left');
  });
});
