export type Checkout = { id: string; dir: string; home: string; branch: string; base: string };

export type Delta = { path: string; before: Buffer | null; after: Buffer | null };

export type Leftover = Pick<Checkout, 'id' | 'dir' | 'home' | 'branch'>;

export type Worktrees = {
  add: (id: string, base: string) => Promise<Checkout>;
  delta: (checkout: Checkout) => Promise<Delta[]>;
  remove: (checkout: Leftover) => Promise<void>;
  leftovers: () => Promise<Leftover[]>;
};
