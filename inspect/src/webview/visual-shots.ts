const FOUND_TRIES = 3;
const FOUND_TIMEOUT_MS = 800;
const RETRY_MS = 300;
const KEPT_BASELINES = 8;
const PAGE_ROOT = /^\((?:html|page|body)\)/;

type Deps = {
  shoot: (source: string) => Promise<string | null>;
  found: (source: string) => Promise<boolean>;
  wait: (ms: number) => Promise<void>;
  keep: (change: number, before: string | null, after: string | null) => void;
};

type Ticket = { source: string; before: string | null };

const shootable = (source: string | null): source is string => source !== null && !PAGE_ROOT.test(source);

export function visualShots({ shoot, found, wait, keep }: Deps) {
  const bases = new Map<string, string>();
  const tickets: Ticket[] = [];
  let line: Promise<void> = Promise.resolve();

  const safeShoot = (source: string): Promise<string | null> => shoot(source).catch(() => null);

  const remember = (source: string, png: string) => {
    bases.delete(source);
    bases.set(source, png);
    const oldest = bases.keys().next().value;
    if (bases.size > KEPT_BASELINES && oldest !== undefined) {
      bases.delete(oldest);
    }
  };

  const refound = async (source: string): Promise<boolean> => {
    for (let attempt = 0; attempt < FOUND_TRIES; attempt++) {
      const seen = await Promise.race([found(source).catch(() => false), wait(FOUND_TIMEOUT_MS).then(() => false)]);
      if (seen) {
        return true;
      }
      await wait(RETRY_MS);
    }

    return false;
  };

  async function baseline(source: string | null) {
    if (!shootable(source) || bases.has(source)) {
      return;
    }
    const png = await safeShoot(source);
    if (png !== null) {
      remember(source, png);
    }
  }

  async function finish(change: number) {
    const ticket = tickets.shift();
    if (!ticket) {
      return;
    }
    const { source, before } = ticket;
    const after = shootable(source) && (await refound(source)) ? await safeShoot(source) : null;
    keep(change, before, after);
    if (after !== null) {
      remember(source, after);
    }
  }

  return {
    baseline,
    writing: (source: string) => void tickets.push({ source, before: shootable(source) ? (bases.get(source) ?? null) : null }),
    refused: () => void tickets.shift(),
    settled: (change: number): Promise<void> => (line = line.then(() => finish(change)))
  };
}
