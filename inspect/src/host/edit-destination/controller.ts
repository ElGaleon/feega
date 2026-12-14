import type { Leftover, Worktrees } from '../agent-runs/worktrees';
import { BUSY_LABEL, BUSY_OF_ENDING, DEFAULT_DESTINATION, EDIT_DESTINATIONS, EditBusy, EditDestination, EditEnding, EditOutcome, type EditOption, type EditReply, type EditView } from './destination';
import type { EditTrees, Probe, Tree } from './trees';

export type SavedTree = { id: string; base: string; pr: string | null };

export type Saved = { choice: EditDestination; tree: SavedTree | null };

export type DestinationDeps = {
  trees: EditTrees;
  worktrees: Worktrees;
  stored: { load: () => Saved | undefined; save: (saved: Saved) => unknown };
  fallback: () => EditDestination;
  pending: () => Promise<number>;
  settle: () => Promise<unknown>;
  useRoot: (dir: string | null) => Promise<unknown>;
  confirm: (question: string, yes: string) => Promise<boolean>;
  notify: (text: string) => unknown;
  open: (url: string) => unknown;
  post: (view: EditView) => unknown;
  newId: () => string;
};

type Held = Leftover & SavedTree;

type Ask = { question: string; yes: string };

const FROM_HEAD = 'HEAD';
const ADD_ATTEMPTS = 3;
const COMMIT_MESSAGE = 'Feega edits';
const NOT_GIT = 'This folder is not a git repository, so edits cannot go to a worktree.';
const DETACHED = 'Check out a branch first: merging and pull requests need one.';
const DIRTY = 'Your uncommitted changes are not in the worktree: it starts from the last commit.';
const NO_TREE = 'There is no edit worktree to finish.';
const GONE = 'The edit worktree was removed outside Feega. Edits go to your current branch.';
const NOTHING = 'There are no edits to merge. The worktree was removed.';

const whereOf = (probe: Probe) => (!probe.git ? 'no git' : (probe.branch ?? 'detached HEAD'));

const worktreeBlock = (probe: Probe): string | null => (!probe.git ? NOT_GIT : probe.branch === null ? DETACHED : null);

const plural = (n: number) => `${n} edit${n === 1 ? '' : 's'}`;

export function editDestination(deps: DestinationDeps) {
  let choice = DEFAULT_DESTINATION;
  let tree: Held | null = null;
  let busy: EditBusy | null = null;
  let error: string | null = null;

  const save = () => deps.stored.save({ choice, tree: tree && { id: tree.id, base: tree.base, pr: tree.pr } });

  const whereNow = (probe: Probe) => (choice === EditDestination.Worktree && tree ? `worktree ${tree.branch}` : whereOf(probe));

  async function view(): Promise<EditView> {
    const probe = await deps.trees.probe();
    const block = worktreeBlock(probe);
    const reasons: Record<EditDestination, string | null> = { [EditDestination.CurrentBranch]: null, [EditDestination.Worktree]: block };
    const options: EditOption[] = Object.values(EditDestination).map((destination) => ({ destination, label: EDIT_DESTINATIONS[destination].label, description: EDIT_DESTINATIONS[destination].description, reason: reasons[destination] }));
    const warning = choice === EditDestination.Worktree && probe.dirty ? DIRTY : null;

    return { choice, where: whereNow(probe), options, tree: tree && { branch: tree.branch, base: tree.base, pr: tree.pr }, warning, busy: busy && { kind: busy, label: BUSY_LABEL[busy] }, error };
  }

  const show = async () => deps.post(await view());

  const fail = (text: string) => ((error = text), deps.notify(text));

  async function running(kind: EditBusy, work: () => Promise<unknown>): Promise<EditReply> {
    if (busy) {
      return { outcome: EditOutcome.Busy, text: 'Another edit action is still running.' };
    }

    busy = kind;
    error = null;
    await show();
    try {
      await work();
    } catch (failure) {
      fail((failure as Error).message);
    } finally {
      busy = null;
      await show();
    }

    return error ? { outcome: EditOutcome.Failed, text: error } : { outcome: EditOutcome.Done, text: 'Done.' };
  }

  async function create(probe: Probe): Promise<Held> {
    let failure = new Error('no attempt made');
    for (let attempt = 0; attempt < ADD_ATTEMPTS; attempt++) {
      const id = deps.newId();
      try {
        const checkout = await deps.worktrees.add(id, FROM_HEAD);

        return { id, home: checkout.home, dir: checkout.dir, branch: checkout.branch, base: probe.branch ?? '', pr: null };
      } catch (error) {
        failure = error as Error;
      }
    }

    throw failure;
  }

  async function enter(probe: Probe): Promise<boolean> {
    const block = worktreeBlock(probe);
    if (block) {
      fail(block);
      return false;
    }

    try {
      tree ??= await create(probe);
    } catch (error) {
      fail(`Could not create the worktree: ${(error as Error).message}`);
      return false;
    }

    probe.dirty && deps.notify(DIRTY);
    choice = EditDestination.Worktree;
    await deps.useRoot(tree.dir);

    return true;
  }

  async function resume() {
    const saved = deps.stored.load();
    const probe = await deps.trees.probe();
    const found = probe.git ? await deps.worktrees.leftovers().catch((): Leftover[] => []) : [];
    const match = saved?.tree ? found.find((left) => left.id === saved.tree!.id) : found[0];
    const lost = Boolean(saved?.tree && !match);
    const wanted = lost ? EditDestination.CurrentBranch : (saved?.choice ?? deps.fallback());
    lost && deps.notify(GONE);
    tree = match ? { ...match, base: saved?.tree?.base ?? probe.branch ?? '', pr: saved?.tree?.pr ?? null } : null;
    choice = EditDestination.CurrentBranch;
    wanted === EditDestination.Worktree && (await enter(probe));
    await save();
    await show();
  }

  const switchAsk = (n: number, probe: Probe, next: EditDestination): Ask => ({
    question: `${plural(n)} stay in ${whereNow(probe)} until you merge or discard them. Nothing is moved. New edits go to ${EDIT_DESTINATIONS[next].label.toLowerCase()}.`,
    yes: 'Switch'
  });

  const BUSY_OF_DESTINATION: Record<EditDestination, EditBusy> = { [EditDestination.CurrentBranch]: EditBusy.ToBranch, [EditDestination.Worktree]: EditBusy.ToWorktree };

  const choose = async (next: EditDestination): Promise<EditReply> => (next === choice ? { outcome: EditOutcome.Done, text: 'Already there.' } : running(BUSY_OF_DESTINATION[next], () => chosen(next)));

  async function chosen(next: EditDestination) {
    const probe = await deps.trees.probe();
    const pending = await deps.pending();
    const ask = switchAsk(pending, probe, next);
    if (pending > 0 && !(await deps.confirm(ask.question, ask.yes))) {
      return;
    }

    if (next === EditDestination.Worktree) {
      await enter(probe);
    } else {
      choice = EditDestination.CurrentBranch;
      await deps.useRoot(null);
    }
    await save();
  }

  async function leave(held: Held) {
    const active = choice === EditDestination.Worktree;
    active && (await deps.useRoot(null));
    await deps.worktrees.remove(held).catch((failure: Error) => fail(`Could not remove ${held.branch}: ${failure.message}`));
    tree = null;
    choice = EditDestination.CurrentBranch;
    await save();
  }

  async function prepared(held: Held) {
    choice === EditDestination.Worktree && (await deps.settle());
    await deps.trees.commitAll(held, COMMIT_MESSAGE);
  }

  async function merge(held: Held) {
    const probe = await deps.trees.probe();
    if (probe.branch === null) {
      return fail(DETACHED);
    }

    await prepared(held);
    if ((await deps.trees.ahead(held)) === 0) {
      await leave(held);
      return deps.notify(NOTHING);
    }

    const out = await deps.trees.merge(held);
    if (!out.ok) {
      return fail(out.reason);
    }

    await leave(held);
    deps.notify(`Merged ${held.branch} into ${probe.branch}.`);
  }

  async function pullRequest(held: Held) {
    const into = held.base || (await deps.trees.probe()).branch;
    if (!into) {
      return fail(DETACHED);
    }
    await prepared(held);
    const out = await deps.trees.pullRequest(held, into, COMMIT_MESSAGE);
    if (!out.ok) {
      return fail(out.reason);
    }

    held.pr = out.url;
    await save();
    deps.open(out.url);
    deps.notify(`Opened ${out.url}`);
  }

  async function discard(held: Held) {
    await leave(held);
  }

  const ENDINGS: Record<EditEnding, (held: Held) => Promise<unknown>> = {
    [EditEnding.Merge]: merge,
    [EditEnding.PullRequest]: pullRequest,
    [EditEnding.Discard]: discard
  };

  async function end(ending: EditEnding): Promise<EditReply> {
    if (!tree) {
      fail(NO_TREE);
      await show();
      return { outcome: EditOutcome.Failed, text: NO_TREE };
    }

    const held = tree;

    return running(BUSY_OF_ENDING[ending], () => ENDINGS[ending](held));
  }

  return { resume, choose, end, show, view, root: (): Tree | null => tree };
}

export type Destination = ReturnType<typeof editDestination>;
