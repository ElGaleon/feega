import { describe, expect, it } from 'vitest';
import { LinkEnd, Linked, deviceLink, type DeviceApi, type Credentials } from './device-link';

type Call = string;

function rig(over: { signedIn?: boolean; consent?: boolean; creds?: Credentials | null; requests?: { id: string; projectId: string }[]; dirs?: Record<string, string>; host?: (dir: string) => Promise<{ id: string; url: string }>; linkFails?: boolean } = {}) {
  const calls: Call[] = [];
  let creds: Credentials | null = over.creds ?? null;
  let queue = over.requests ?? [];
  const api: DeviceApi = {
    register: async (name, platform) => (calls.push(`register ${name} ${platform}`), { id: 'dev-1', secret: 's3' }),
    approve: async (id) => void calls.push(`approve ${id}`),
    link: async (_creds, known) => {
      calls.push(`link ${known.join(',')}`);
      if (over.linkFails) {
        return LinkEnd.Refused;
      }
      const sent = queue;
      queue = [];
      return { requests: sent };
    },
    answer: async (_creds, requestId, answer) => void calls.push(`answer ${requestId} ${JSON.stringify(answer)}`)
  };
  const link = deviceLink({
    api,
    signedIn: () => over.signedIn ?? true,
    consent: async () => (calls.push('consent'), over.consent ?? true),
    creds: { get: () => creds, set: (next) => (creds = next), clear: () => (creds = null) },
    identity: { name: 'MacBook', platform: 'mac' },
    local: { known: () => ['p1'], dirOf: (id) => (over.dirs ?? { p1: '/work/shop' })[id] ?? null },
    host: over.host ?? (async (dir) => (calls.push(`host ${dir}`), { id: 'ses-1', url: 'https://x/s/ses-1' }))
  });

  return { link, calls, creds: () => creds };
}

describe('deviceLink', () => {
  it('does nothing while signed out', async () => {
    const { link, calls } = rig({ signedIn: false });

    expect(await link.tick()).toBe(Linked.SignedOut);
    expect(calls).toEqual([]);
  });

  it('asks the person on this computer before it registers anything', async () => {
    const { link, calls, creds } = rig();

    expect(await link.tick()).toBe(Linked.Up);

    expect(calls.slice(0, 3)).toEqual(['consent', 'register MacBook mac', 'approve dev-1']);
    expect(creds()).toEqual({ id: 'dev-1', secret: 's3' });
  });

  it('registers nothing when the person says no, and does not ask again until the app restarts', async () => {
    const { link, calls } = rig({ consent: false });

    expect(await link.tick()).toBe(Linked.Declined);
    expect(await link.tick()).toBe(Linked.Declined);

    expect(calls).toEqual(['consent']);
  });

  it('reports the projects it already has and answers an open request by hosting the folder it knows', async () => {
    const { link, calls } = rig({ creds: { id: 'dev-1', secret: 's3' }, requests: [{ id: 'r1', projectId: 'p1' }] });

    await link.tick();

    expect(calls).toEqual(['link p1', 'host /work/shop', 'answer r1 {"event":"opened","sessionId":"ses-1"}']);
  });

  it('refuses a project this computer never opened, whatever the web asked', async () => {
    const { link, calls } = rig({ creds: { id: 'dev-1', secret: 's3' }, requests: [{ id: 'r1', projectId: 'p9' }] });

    await link.tick();

    expect(calls).toEqual(['link p1', 'answer r1 {"event":"failed","failure":"not on this computer"}']);
  });

  it('tells the web when hosting fails instead of leaving the request to expire', async () => {
    const { link, calls } = rig({ creds: { id: 'dev-1', secret: 's3' }, requests: [{ id: 'r1', projectId: 'p1' }], host: async () => Promise.reject(new Error('port busy')) });

    await link.tick();

    expect(calls.at(-1)).toBe('answer r1 {"event":"failed","failure":"port busy"}');
  });

  it('forgets its credentials when the account revoked the device, and stays quiet until restart', async () => {
    const { link, creds, calls } = rig({ creds: { id: 'dev-1', secret: 's3' }, linkFails: true });

    expect(await link.tick()).toBe(Linked.Revoked);
    expect(creds()).toBeNull();
    expect(await link.tick()).toBe(Linked.Revoked);
    expect(calls).toEqual(['link p1']);
  });
});
