import type { SharedSession } from '../../../npx/src/device-share';

type Events = { onShare: (session: SharedSession) => void; onExit: (tail: string) => void };

type Running = { stop: () => Promise<void> };

export type Starter = (dir: string, events: Events) => Promise<Running>;

type Deps = { start: Starter; timeoutMs?: number };

const SHARE_TIMEOUT_MS = 120_000;

export function deviceHost({ start, timeoutMs = SHARE_TIMEOUT_MS }: Deps) {
  const hosted = new Map<string, Promise<SharedSession>>();
  const running = new Map<string, Running>();

  function launch(dir: string): Promise<SharedSession> {
    return new Promise<SharedSession>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('did not share in time')), timeoutMs);
      const settle = () => clearTimeout(timer);

      start(dir, {
        onShare: (session) => (settle(), resolve(session)),
        onExit: (tail) => (settle(), running.delete(dir), reject(new Error(tail || 'editor exited')))
      }).then((started) => running.set(dir, started), (failure: Error) => (settle(), reject(failure)));
    });
  }

  async function open(dir: string): Promise<SharedSession> {
    const existing = hosted.get(dir);
    if (existing) {
      return existing;
    }

    const pending = launch(dir);
    hosted.set(dir, pending);

    return pending.catch(async (failure: Error) => {
      hosted.delete(dir);
      await running.get(dir)?.stop();
      running.delete(dir);
      throw failure;
    });
  }

  const stopAll = async (): Promise<void> => {
    await Promise.all([...running.values()].map((started) => started.stop()));
    running.clear();
    hosted.clear();
  };

  return { open, stopAll };
}
