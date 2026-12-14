import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const KEPT_CHANGES = 50;

export type Shot = { before: string | null; after: string | null };

export type ShotStore = {
  ids: () => Promise<number[]>;
  read: (id: number) => Promise<Shot | null>;
  write: (id: number, shot: Shot) => Promise<void>;
  remove: (id: number) => Promise<void>;
};

type Props = { store: ShotStore; cap?: number };

const hasPicture = ({ before, after }: Shot): boolean => before !== null || after !== null;

export function captureRegistry({ store, cap = KEPT_CHANGES }: Props) {
  let known: number[] = [];

  async function trim() {
    const dropped = known.slice(0, Math.max(0, known.length - cap));
    known = known.slice(dropped.length);
    await Promise.all(dropped.map((id) => store.remove(id)));
  }

  return {
    load: async () => {
      known = (await store.ids()).sort((a, b) => a - b);
    },
    has: (id: number): boolean => known.includes(id),
    get: async (id: number): Promise<Shot | null> => (known.includes(id) ? store.read(id) : null),
    record: async (id: number, shot: Shot) => {
      if (!hasPicture(shot)) {
        return;
      }
      await store.write(id, shot);
      known = [...known.filter((one) => one !== id), id].sort((a, b) => a - b);
      await trim();
    },
    forget: async (id: number) => {
      known = known.filter((one) => one !== id);
      await store.remove(id);
    }
  };
}

export function memoryShotStore(): ShotStore {
  const held = new Map<number, Shot>();

  return {
    ids: async () => [...held.keys()],
    read: async (id) => held.get(id) ?? null,
    write: async (id, shot) => void held.set(id, shot),
    remove: async (id) => void held.delete(id)
  };
}

const SIDES = ['before', 'after'] as const;

const FILE = /^(\d+)-(?:before|after)\.png$/;

const fileOf = (dir: string, id: number, side: (typeof SIDES)[number]) => join(dir, `${id}-${side}.png`);

export function diskShotStore(dir: string): ShotStore {
  const readSide = (id: number, side: (typeof SIDES)[number]) => readFile(fileOf(dir, id, side)).then((bytes) => bytes.toString('base64'), () => null);

  return {
    ids: async () => {
      const names = await readdir(dir).catch(() => [] as string[]);

      return [...new Set(names.flatMap((name) => FILE.exec(name)?.[1] ?? []).map(Number))];
    },
    read: async (id) => {
      const shot = { before: await readSide(id, 'before'), after: await readSide(id, 'after') };

      return hasPicture(shot) ? shot : null;
    },
    write: async (id, shot) => {
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, '.gitignore'), '*\n');
      for (const side of SIDES) {
        const png = shot[side];
        await (png === null ? rm(fileOf(dir, id, side), { force: true }) : writeFile(fileOf(dir, id, side), Buffer.from(png, 'base64')));
      }
    },
    remove: async (id) => {
      await Promise.all(SIDES.map((side) => rm(fileOf(dir, id, side), { force: true })));
    }
  };
}
