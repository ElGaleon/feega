import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Undo, publishesOf, recordPublish, undoPublish, type Taped } from './publishes';
import type { SiteHub } from './repo-port';

const BASE = { orgId: 'org-1', origin: 'https://a.test', repo: 'ada/site', branch: 'main' };
const SCOPE = BASE as never;
const WHO = { userId: 'u1', name: 'Ada' };

type Row = Record<string, unknown>;

function fakeDb(rows: Row[] = []): SupabaseClient {
  const from = () => {
    const tests: ((row: Row) => boolean)[] = [];
    let patch: Row | null = null;
    const hits = () => rows.filter((row) => tests.every((test) => test(row)));
    const run = () => {
      if (patch) {
        hits().forEach((row) => Object.assign(row, patch));
      }

      return { data: hits().map((row) => ({ ...row })), error: null };
    };
    const chain: Record<string, unknown> = {
      eq: (column: string, value: unknown) => (tests.push((row) => row[column] === value), chain),
      is: (column: string, value: unknown) => (tests.push((row) => (row[column] ?? null) === value), chain),
      order: () => chain,
      limit: () => chain,
      select: () => chain,
      update: (values: Row) => ((patch = values), chain),
      insert: (values: Row) => (rows.push({ id: `p${rows.length + 1}`, created_at: '2026-12-22T10:00:00Z', undone_at: null, ...values }), Promise.resolve({ error: null })),
      maybeSingle: () => Promise.resolve({ data: run().data[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => unknown) => resolve(run())
    };

    return chain;
  };

  return { from } as unknown as SupabaseClient;
}

function fakeHub(trees: Record<string, Record<string, string>>, head: string) {
  const commits: { parent: string; files: Record<string, string | null>; message: string }[] = [];
  const hub = {
    headOf: async () => head,
    treeAt: async (_repo: string, ref: string) => Object.entries(trees[ref] ?? {}).map(([path, text]) => ({ path, sha: `sha:${text}`, size: text.length })),
    blobText: async (_repo: string, sha: string) => sha.slice(4),
    commitFiles: async (args: { parent: string; files: Record<string, string | null>; message: string }) => (commits.push(args), 'undo-sha')
  } as unknown as SiteHub;

  return { hub, commits };
}

const published: Taped = { sha: 'c1', parent: 'c0', paths: ['index.html'], message: 'Edit text: index.html' };

describe('publishes', () => {
  it('records a publish and lists the newest not undone', async () => {
    const db = fakeDb();

    await recordPublish(db, SCOPE, WHO, published);

    expect(await publishesOf(db, SCOPE)).toEqual([expect.objectContaining({ id: 'p1', commitSha: 'c1', paths: ['index.html'], by: 'Ada' })]);
  });
});

describe('undoPublish', () => {
  async function recorded(trees: Record<string, Record<string, string>>, head: string, taped: Taped = published) {
    const db = fakeDb();
    await recordPublish(db, SCOPE, WHO, taped);
    const { hub, commits } = fakeHub(trees, head);

    return { db, hub, commits, undo: () => undoPublish(db, hub, SCOPE, 'p1', WHO) };
  }

  it('puts the previous text back on top of the head', async () => {
    const { undo, commits } = await recorded({ c0: { 'index.html': 'old' }, c1: { 'index.html': 'new' }, h2: { 'index.html': 'new', 'other.html': 'x' } }, 'h2');

    expect(await undo()).toEqual({ outcome: Undo.Done, sha: 'undo-sha' });
    expect(commits).toEqual([{ repo: 'ada/site', branch: 'main', parent: 'h2', files: { 'index.html': 'old' }, message: expect.stringContaining('Undo') }]);
  });

  it('deletes a file the publish added', async () => {
    const { undo, commits } = await recorded({ c0: {}, c1: { 'index.html': 'new' }, h2: { 'index.html': 'new' } }, 'h2');

    await undo();

    expect(commits[0].files).toEqual({ 'index.html': null });
  });

  it('refuses, naming the file, when someone changed it since', async () => {
    const { undo, commits } = await recorded({ c0: { 'index.html': 'old' }, c1: { 'index.html': 'new' }, h2: { 'index.html': 'newer' } }, 'h2');

    expect(await undo()).toEqual({ outcome: Undo.Changed, paths: ['index.html'] });
    expect(commits).toEqual([]);
  });

  it('touches nothing when only some files changed since', async () => {
    const taped = { ...published, paths: ['index.html', 'about.html'] };
    const { undo, commits } = await recorded({ c0: { 'index.html': 'a0', 'about.html': 'b0' }, c1: { 'index.html': 'a1', 'about.html': 'b1' }, h2: { 'index.html': 'a1', 'about.html': 'b2' } }, 'h2', taped);

    expect(await undo()).toEqual({ outcome: Undo.Changed, paths: ['about.html'] });
    expect(commits).toEqual([]);
  });

  it('cannot be undone twice', async () => {
    const { undo } = await recorded({ c0: { 'index.html': 'old' }, c1: { 'index.html': 'new' }, h2: { 'index.html': 'new' } }, 'h2');

    await undo();

    expect(await undo()).toEqual({ outcome: Undo.Gone });
  });

  it('says gone for a publish of another site', async () => {
    const db = fakeDb();
    await recordPublish(db, SCOPE, WHO, published);
    const { hub } = fakeHub({}, 'h');

    expect(await undoPublish(db, hub, { ...BASE, orgId: 'org-2' } as never, 'p1', WHO)).toEqual({ outcome: Undo.Gone });
  });
});
