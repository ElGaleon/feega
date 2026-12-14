import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { captureRegistry, diskShotStore, memoryShotStore, type Shot } from './capture-registry';

const shot = (tag: string): Shot => ({ before: `b-${tag}`, after: `a-${tag}` });

describe('captureRegistry', () => {
  it('returns what was recorded for a change and nothing for another', async () => {
    const registry = captureRegistry({ store: memoryShotStore(), cap: 50 });
    await registry.load();
    await registry.record(7, shot('7'));

    expect(await registry.get(7)).toEqual(shot('7'));
    expect(await registry.get(8)).toBeNull();
    expect(registry.has(7)).toBe(true);
    expect(registry.has(8)).toBe(false);
  });

  it('keeps only the newest changes once the cap is passed', async () => {
    const registry = captureRegistry({ store: memoryShotStore(), cap: 3 });
    await registry.load();
    for (const id of [1, 2, 3, 4, 5]) {
      await registry.record(id, shot(String(id)));
    }

    expect([1, 2, 3, 4, 5].map((id) => registry.has(id))).toEqual([false, false, true, true, true]);
    expect(await registry.get(1)).toBeNull();
  });

  it('records nothing when both captures failed', async () => {
    const registry = captureRegistry({ store: memoryShotStore(), cap: 3 });
    await registry.load();
    await registry.record(1, { before: null, after: null });

    expect(registry.has(1)).toBe(false);
  });

  it('keeps one side when the other capture failed', async () => {
    const registry = captureRegistry({ store: memoryShotStore(), cap: 3 });
    await registry.load();
    await registry.record(1, { before: 'b', after: null });

    expect(await registry.get(1)).toEqual({ before: 'b', after: null });
  });

  it('forgets a change on request', async () => {
    const registry = captureRegistry({ store: memoryShotStore(), cap: 3 });
    await registry.load();
    await registry.record(1, shot('1'));
    await registry.forget(1);

    expect(registry.has(1)).toBe(false);
    expect(await registry.get(1)).toBeNull();
  });

  it('finds again after a restart what the store holds', async () => {
    const store = memoryShotStore();
    const first = captureRegistry({ store, cap: 50 });
    await first.load();
    await first.record(4, shot('4'));

    const second = captureRegistry({ store, cap: 50 });
    await second.load();

    expect(second.has(4)).toBe(true);
    expect(await second.get(4)).toEqual(shot('4'));
  });
});

describe('diskShotStore', () => {
  let dir = '';

  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  it('writes png files under its folder, shielded from git, and reads them back', async () => {
    dir = mkdtempSync(join(tmpdir(), 'shots-'));
    const store = diskShotStore(join(dir, '.feega/visual'));
    const png = Buffer.from('not really a png').toString('base64');
    await store.write(3, { before: png, after: null });

    expect(readdirSync(join(dir, '.feega/visual')).sort()).toEqual(['.gitignore', '3-before.png']);
    expect(readFileSync(join(dir, '.feega/visual/.gitignore'), 'utf8')).toBe('*\n');
    expect(await store.read(3)).toEqual({ before: png, after: null });
    expect(await store.ids()).toEqual([3]);

    await store.remove(3);
    expect(await store.ids()).toEqual([]);
  });

  it('reads nothing from a folder that does not exist', async () => {
    dir = mkdtempSync(join(tmpdir(), 'shots-'));
    const store = diskShotStore(join(dir, 'missing'));

    expect(await store.ids()).toEqual([]);
    expect(await store.read(1)).toBeNull();
  });
});
