const FOUND_TRIES = 3;
const FOUND_TIMEOUT_MS = 800;
const RETRY_MS = 300;

type Deps = {
  key: () => string | null;
  shoot: () => Promise<string | null>;
  found: () => Promise<boolean>;
  wait: (ms: number) => Promise<void>;
  keep: (change: number, before: string | null, after: string | null) => void;
};

type Base = { key: string; png: string };

export function visualShots({ key, shoot, found, wait, keep }: Deps) {
  let base: Base | null = null;
  let line: Promise<void> = Promise.resolve();

  const safeShoot = (): Promise<string | null> => shoot().catch(() => null);

  const refound = async (): Promise<boolean> => {
    for (let attempt = 0; attempt < FOUND_TRIES; attempt++) {
      const seen = await Promise.race([found().catch(() => false), wait(FOUND_TIMEOUT_MS).then(() => false)]);
      if (seen) {
        return true;
      }
      await wait(RETRY_MS);
    }

    return false;
  };

  async function baseline() {
    const at = key();
    if (at === null) {
      base = null;
      return;
    }
    if (base?.key === at) {
      return;
    }
    const png = await safeShoot();
    base = png === null ? null : { key: at, png };
  }

  async function settled(change: number) {
    const at = key();
    const before = at !== null && base?.key === at ? base.png : null;
    const after = at !== null && (await refound()) ? await safeShoot() : null;
    keep(change, before, after);
    if (at !== null && after !== null) {
      base = { key: at, png: after };
    }
  }

  return {
    baseline,
    edited: (change: number): Promise<void> => (line = line.then(() => settled(change)))
  };
}
