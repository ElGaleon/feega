import { describe, expect, it } from 'vitest';
import { httpDeviceApi } from './device-api';
import { LinkEnd } from './device-link';

const BASE = 'https://oh.feega.app';
const CREDS = { id: 'dev-1', secret: 's3' };

function rig(reply: { status: number; body: unknown }, token: string | null = 'user-tok') {
  const seen: { url: string; init: RequestInit }[] = [];
  const send = (async (url: string, init: RequestInit) => (seen.push({ url, init }), { ok: reply.status < 400, status: reply.status, json: async () => reply.body })) as unknown as typeof fetch;

  return { api: httpDeviceApi({ base: BASE, token: async () => token, fetch: send }), seen };
}

const headersOf = (init: RequestInit) => init.headers as Record<string, string>;

describe('httpDeviceApi', () => {
  it('registers with the account token', async () => {
    const { api, seen } = rig({ status: 201, body: { id: 'dev-1', secret: 's3' } });

    expect(await api.register('MacBook', 'mac' as never)).toEqual(CREDS);
    expect(seen[0].url).toBe(`${BASE}/api/v1/devices`);
    expect(headersOf(seen[0].init).authorization).toBe('Bearer user-tok');
  });

  it('proves the device with its own secret on every later call', async () => {
    const { api, seen } = rig({ status: 200, body: { requests: [{ id: 'r1', projectId: 'p1' }] } });

    expect(await api.link(CREDS, ['p1'])).toEqual({ requests: [{ id: 'r1', projectId: 'p1' }] });
    expect(headersOf(seen[0].init)['x-feega-device']).toBe('dev-1:s3');
    expect(seen[0].init.body).toBe('{"known":["p1"]}');
  });

  it('reads a refusal by the server as a revocation, but an expired account token as a plain failure', async () => {
    expect(await rig({ status: 401, body: { error: 'device_unauthorized' } }).api.link(CREDS, [])).toBe(LinkEnd.Refused);
    await expect(rig({ status: 401, body: { error: 'Missing or invalid Authorization header' } }).api.link(CREDS, [])).rejects.toThrow();
    await expect(rig({ status: 200, body: {} }, null).api.link(CREDS, [])).rejects.toThrow('signed out');
  });
});
