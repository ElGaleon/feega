import { execFile } from 'node:child_process';
import { access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Checkout, Delta, Leftover, Worktrees } from './worktrees';

const TIMEOUT_MS = 60_000;
const MAX_OUTPUT = 64_000_000;
const HOME_DIR = '.feega-worktrees';
const BRANCH_ROOT = 'feega/agent-';
const BRANCH_REF = `refs/heads/${BRANCH_ROOT}`;
const NO_PROMPT_ENV = { GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' };
const FALLBACK_IDENTITY = { GIT_AUTHOR_NAME: 'Feega', GIT_AUTHOR_EMAIL: 'noreply@feega.app', GIT_COMMITTER_NAME: 'Feega', GIT_COMMITTER_EMAIL: 'noreply@feega.app' };
const HEAD_ROW = 'worktree ';
const BRANCH_ROW = 'branch ';

type Run = { code: number; out: Buffer; err: string };

const nul = (run: Run) => run.out.toString('utf8').split('\0').filter(Boolean);

const exists = (path: string) => access(path).then(() => true, () => false);

export function gitWorktrees(root: string, base: NodeJS.ProcessEnv = process.env): Worktrees {
  const run = (cwd: string, args: string[], env: NodeJS.ProcessEnv = {}): Promise<Run> =>
    new Promise((resolve) => {
      execFile('git', args, { cwd, env: { ...base, ...NO_PROMPT_ENV, ...env }, encoding: 'buffer', maxBuffer: MAX_OUTPUT, timeout: TIMEOUT_MS }, (error, stdout, stderr) => {
        const code = error ? (typeof error.code === 'number' ? error.code : 1) : 0;
        resolve({ code, out: stdout, err: stderr.toString('utf8') });
      });
    });

  const must = async (cwd: string, args: string[], env?: NodeJS.ProcessEnv): Promise<Run> => {
    const done = await run(cwd, args, env);
    if (done.code !== 0) {
      throw new Error(done.err.trim() || `git ${args.join(' ')} failed`);
    }

    return done;
  };

  const text = async (cwd: string, args: string[]) => (await must(cwd, args)).out.toString('utf8').trim();

  const identity = async (cwd: string) => ((await run(cwd, ['var', 'GIT_COMMITTER_IDENT'])).code === 0 ? {} : FALLBACK_IDENTITY);

  const blob = async (cwd: string, rev: string, path: string): Promise<Buffer | null> => {
    const done = await run(cwd, ['cat-file', 'blob', `${rev}:${path}`]);

    return done.code === 0 ? done.out : null;
  };

  const top = () => text(root, ['rev-parse', '--show-toplevel']);

  const prefix = () => text(root, ['rev-parse', '--show-prefix']);

  const homeOf = async (id: string) => join(dirname(await top()), HOME_DIR, id);

  async function add(id: string, rev: string): Promise<Checkout> {
    const home = await homeOf(id);
    const branch = `${BRANCH_ROOT}${id}`;
    await must(root, ['worktree', 'add', '-q', '-b', branch, home, rev]);

    return { id, home, dir: join(home, await prefix()), branch, base: rev };
  }

  async function delta({ home, dir, base: rev }: Checkout): Promise<Delta[]> {
    const env = await identity(home);
    await must(home, ['add', '-A']);
    if ((await run(home, ['diff', '--cached', '--quiet'])).code !== 0) {
      await must(home, ['-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', 'Agent changes'], env);
    }

    const where = await prefix();
    const paths = nul(await must(dir, ['diff', '--name-only', '-z', '--no-renames', '--relative', rev, 'HEAD', '--', '.']));

    return Promise.all(paths.map(async (path) => ({ path, before: await blob(home, rev, `${where}${path}`), after: await blob(home, 'HEAD', `${where}${path}`) })));
  }

  async function remove({ home, branch }: Leftover) {
    if (await exists(home)) {
      await must(root, ['worktree', 'remove', '--force', home]);
    }
    await run(root, ['worktree', 'prune']);
    await run(root, ['branch', '-D', branch]);
  }

  async function leftovers(): Promise<Leftover[]> {
    const rows = (await text(root, ['worktree', 'list', '--porcelain'])).split('\n\n');
    const found: Leftover[] = [];
    const where = await prefix();
    for (const row of rows) {
      const lines = row.split('\n');
      const home = lines.find((l) => l.startsWith(HEAD_ROW))?.slice(HEAD_ROW.length);
      const ref = lines.find((l) => l.startsWith(BRANCH_ROW))?.slice(BRANCH_ROW.length);
      if (home && ref?.startsWith(BRANCH_REF)) {
        found.push({ id: ref.slice(BRANCH_REF.length), home, dir: join(home, where), branch: ref.slice('refs/heads/'.length) });
      }
    }

    return found;
  }

  return { add, delta, remove, leftovers };
}
