import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { WorktreeKind } from '../agent-runs/worktrees';
import { gitWorktrees } from '../agent-runs/git-worktrees';
import { gitEditTrees } from './git-edit-trees';

const IDENTITY = { GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@t.dev', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@t.dev', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const ENV = { ...process.env, ...IDENTITY };
const sh = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env: ENV, encoding: 'utf8' }).trim();
const made: string[] = [];

function repo() {
  const parent = realpathSync(mkdtempSync(join(tmpdir(), 'feega-et-')));
  made.push(parent);
  const top = join(parent, 'site');
  mkdirSync(top, { recursive: true });
  sh(top, 'init', '-q', '-b', 'main');
  writeFileSync(join(top, 'a.txt'), 'a\n');
  sh(top, 'add', '-A');
  sh(top, 'commit', '-q', '-m', 'first');

  return { parent, top };
}

async function treeOf(top: string, id = 'one') {
  const checkout = await gitWorktrees(top, ENV, WorktreeKind.Edit).add(id, sh(top, 'rev-parse', 'HEAD'));

  return { home: checkout.home, branch: checkout.branch };
}

function fakeGh(parent: string, script: string) {
  const bin = join(parent, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\n${script}\n`);
  chmodSync(join(bin, 'gh'), 0o755);

  return { ...ENV, PATH: `${bin}:${process.env.PATH}` };
}

function noGh(parent: string) {
  const bin = join(parent, 'nogh');
  mkdirSync(bin, { recursive: true });
  symlinkSync(execFileSync('which', ['git'], { encoding: 'utf8' }).trim(), join(bin, 'git'));

  return { ...ENV, PATH: bin };
}

function withOrigin(parent: string, top: string) {
  const bare = join(parent, 'origin.git');
  execFileSync('git', ['init', '-q', '--bare', bare], { env: ENV });
  sh(top, 'remote', 'add', 'origin', bare);

  return bare;
}

afterEach(() => made.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

describe('gitEditTrees probe', () => {
  it('says not a git repository outside one', async () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'feega-et-none-')));
    made.push(dir);

    expect(await gitEditTrees(dir, ENV).probe()).toEqual({ git: false, branch: null, dirty: false });
  });

  it('reports the branch and whether the working tree is dirty', async () => {
    const { top } = repo();
    const trees = gitEditTrees(top, ENV);

    expect(await trees.probe()).toEqual({ git: true, branch: 'main', dirty: false });

    writeFileSync(join(top, 'a.txt'), 'mine\n');
    expect((await trees.probe()).dirty).toBe(true);
  });

  it('reports a detached HEAD as no branch', async () => {
    const { top } = repo();
    sh(top, 'checkout', '-q', '--detach');

    expect(await gitEditTrees(top, ENV).probe()).toEqual({ git: true, branch: null, dirty: false });
  });
});

describe('gitEditTrees merge', () => {
  it('commits the worktree edits and merges them into the checked-out branch', async () => {
    const { top } = repo();
    const trees = gitEditTrees(top, ENV);
    const tree = await treeOf(top);
    writeFileSync(join(tree.home, 'a.txt'), 'edited\n');

    await trees.commitAll(tree, 'Feega edits');
    expect(await trees.ahead(tree)).toBe(1);
    const out = await trees.merge(tree);

    expect(out).toEqual({ ok: true });
    expect(readFileSync(join(top, 'a.txt'), 'utf8')).toBe('edited\n');
    expect(sh(top, 'rev-parse', '--abbrev-ref', 'HEAD')).toBe('main');
  });

  it('commitAll with nothing changed makes no commit', async () => {
    const { top } = repo();
    const trees = gitEditTrees(top, ENV);
    const tree = await treeOf(top);

    await trees.commitAll(tree, 'Feega edits');

    expect(await trees.ahead(tree)).toBe(0);
  });

  it('leaves the user tree and worktree intact on a conflict and names the files', async () => {
    const { top } = repo();
    const trees = gitEditTrees(top, ENV);
    const tree = await treeOf(top);
    writeFileSync(join(tree.home, 'a.txt'), 'from feega\n');
    await trees.commitAll(tree, 'Feega edits');
    writeFileSync(join(top, 'a.txt'), 'from the user\n');
    sh(top, 'commit', '-qam', 'user change');

    const out = await trees.merge(tree);

    expect(out).toMatchObject({ ok: false, conflicts: ['a.txt'] });
    expect(sh(top, 'status', '--porcelain')).toBe('');
    expect(readFileSync(join(top, 'a.txt'), 'utf8')).toBe('from the user\n');
    expect(readFileSync(join(tree.home, 'a.txt'), 'utf8')).toBe('from feega\n');
    expect(sh(top, 'branch', '--list', tree.branch)).toContain(tree.branch);
  });

  it('refuses when the user has uncommitted changes in a file the merge touches', async () => {
    const { top } = repo();
    const trees = gitEditTrees(top, ENV);
    const tree = await treeOf(top);
    writeFileSync(join(tree.home, 'a.txt'), 'from feega\n');
    await trees.commitAll(tree, 'Feega edits');
    writeFileSync(join(top, 'a.txt'), 'mid edit\n');

    const out = await trees.merge(tree);

    expect(out).toMatchObject({ ok: false, conflicts: [] });
    expect(readFileSync(join(top, 'a.txt'), 'utf8')).toBe('mid edit\n');
  });
});

describe('gitEditTrees pullRequest', () => {
  it('says the GitHub CLI is missing and pushes nothing', async () => {
    const { parent, top } = repo();
    const bare = withOrigin(parent, top);
    const trees = gitEditTrees(top, noGh(parent));
    const tree = await treeOf(top);

    const out = await trees.pullRequest(tree, 'main', 'Feega edits');

    expect(out).toMatchObject({ ok: false });
    expect(out.ok === false && out.reason).toMatch(/GitHub CLI/);
    expect(sh(bare, 'branch', '--list')).toBe('');
  });

  it('says gh is not signed in and pushes nothing', async () => {
    const { parent, top } = repo();
    const bare = withOrigin(parent, top);
    const trees = gitEditTrees(top, fakeGh(parent, '[ "$1" = auth ] && exit 1\nexit 0'));
    const tree = await treeOf(top);

    const out = await trees.pullRequest(tree, 'main', 'Feega edits');

    expect(out.ok === false && out.reason).toMatch(/gh auth login/);
    expect(sh(bare, 'branch', '--list')).toBe('');
  });

  it('says there is no origin remote', async () => {
    const { parent, top } = repo();
    const trees = gitEditTrees(top, fakeGh(parent, 'exit 0'));
    const tree = await treeOf(top);

    const out = await trees.pullRequest(tree, 'main', 'Feega edits');

    expect(out.ok === false && out.reason).toMatch(/origin/);
  });

  it('pushes the branch and returns the pull request url', async () => {
    const { parent, top } = repo();
    const bare = withOrigin(parent, top);
    const log = join(parent, 'gh.log');
    const trees = gitEditTrees(top, fakeGh(parent, `echo "$@" >> ${log}\n[ "$1" = pr ] && echo https://github.com/o/r/pull/7\nexit 0`));
    const tree = await treeOf(top);
    writeFileSync(join(tree.home, 'a.txt'), 'edited\n');
    await trees.commitAll(tree, 'Feega edits');

    const out = await trees.pullRequest(tree, 'main', 'Feega edits');

    expect(out).toEqual({ ok: true, url: 'https://github.com/o/r/pull/7' });
    expect(sh(bare, 'branch', '--list')).toContain(tree.branch);
    expect(readFileSync(log, 'utf8')).toContain(`pr create --base main --head ${tree.branch}`);
  });

  it('reports a failed push without opening a pull request', async () => {
    const { parent, top } = repo();
    sh(top, 'remote', 'add', 'origin', join(parent, 'does-not-exist.git'));
    const log = join(parent, 'gh.log');
    const trees = gitEditTrees(top, fakeGh(parent, `echo "$@" >> ${log}\nexit 0`));
    const tree = await treeOf(top);

    const out = await trees.pullRequest(tree, 'main', 'Feega edits');

    expect(out.ok).toBe(false);
    expect(readFileSync(log, 'utf8')).not.toContain('pr create');
  });
});
