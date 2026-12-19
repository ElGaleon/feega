export enum SyncSurface {
  Local = 'local',
  Cloud = 'cloud'
}

export type ProjectFacts = { name: string; framework: string | null; repo: string | null; branch: string | null };

export type PresenceBody = { surface: SyncSurface; device: string | null; edited: boolean };

export type SyncApi = {
  seen: (facts: ProjectFacts) => Promise<{ id: string }>;
  presence: (id: string, body: PresenceBody) => Promise<unknown>;
  thumbnail?: (id: string, jpeg: string) => Promise<unknown>;
};

export type ProjectSyncDeps = {
  api: SyncApi | undefined;
  surface: SyncSurface;
  signedIn: () => Promise<boolean>;
  facts: () => Promise<ProjectFacts | null>;
  device: string | null;
  isGone: (failure: unknown) => boolean;
  edits?: () => Promise<boolean>;
  shoot?: () => Promise<string | null>;
  intervalMs?: number;
};

export const BEAT_MS = 60_000;

export const THUMB_GAP_MS = 3 * BEAT_MS;

export function projectSync({ api, surface, signedIn, facts, device, isGone, edits, shoot, intervalMs = BEAT_MS }: ProjectSyncDeps) {
  let timer: ReturnType<typeof setInterval> | null = null;
  let id: string | null = null;
  let dirty = false;
  let beating = false;
  let stale = true;
  let shotAt = 0;

  async function report(): Promise<void> {
    if (!api) {
      return;
    }
    if (!(await signedIn())) {
      id = null;
      return;
    }
    if (!id) {
      const known = await facts();
      if (!known) {
        return;
      }
      id = (await api.seen(known)).id;
    }

    dirty = (await edits?.()) === true || dirty;
    const edited = dirty;
    try {
      await api.presence(id, { surface, device, edited });
    } catch (failure) {
      id = isGone(failure) ? null : id;
      throw failure;
    }
    dirty = dirty && !edited;
    stale = stale || edited;

    await refreshThumbnail(id);
  }

  async function refreshThumbnail(projectId: string): Promise<void> {
    if (!stale || !shoot || !api?.thumbnail || Date.now() - shotAt < THUMB_GAP_MS) {
      return;
    }

    try {
      const jpeg = await shoot();
      if (!jpeg) {
        return;
      }

      await api.thumbnail(projectId, jpeg);
      stale = false;
      shotAt = Date.now();
    } catch {
      shotAt = Date.now();
    }
  }

  async function beat(): Promise<void> {
    if (beating) {
      return;
    }
    beating = true;
    await report().catch(() => undefined);
    beating = false;
  }

  function start(): void {
    if (timer) {
      return;
    }
    timer = setInterval(() => void beat(), intervalMs);
    (timer as { unref?: () => void }).unref?.();
    void beat();
  }

  function stop(): void {
    if (timer) {
      clearInterval(timer);
    }
    timer = null;
  }

  function reseen(): void {
    id = null;
    stale = true;
    shotAt = 0;
    void beat();
  }

  return { start, stop, reseen, edited: () => void (dirty = true), projectId: () => id };
}
