import { beforeEach, describe, expect, it, vi } from 'vitest';
import { json } from '@sveltejs/kit';

const mocks = vi.hoisted(() => ({ call: null as unknown }));

vi.mock('$lib/server/cli-auth', () => ({
  openOrg: async () => (mocks.call ? { call: mocks.call } : { error: json({ error: 'Missing or invalid Authorization header' }, { status: 401 }) })
}));

import { fakeDb, type FakeDb } from '$lib/server/cloud/testing/fake-db';
import { secretHashOf } from './store';
import { answer, approve, link, list, openOn, register, requestStatus, revoke, DEVICE_HEADER } from './handlers';

const ORG = 'org-1';
const PROJECT = '11111111-1111-4111-8111-111111111111';
const OTHER_PROJECT = '22222222-2222-4222-8222-222222222222';

function as(userId: string, db: FakeDb) {
  mocks.call = { supabase: Object.assign(db, { rpc: async (_name: string, args: { p_id: string; p_secret_hash: string }) => {
    const row = db.tables.devices.find((device) => device.id === args.p_id && device.state === 'pending' && device.secret_hash === args.p_secret_hash);
    if (row) {
      row.state = 'approved';
    }
    return { data: Boolean(row), error: null };
  } }), user: { id: userId }, orgId: ORG };
}

const request = (body?: unknown, headers: Record<string, string> = {}) => new Request('https://oh.feega.app', { method: 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });

async function paired(db: FakeDb) {
  const created = await (await register({ request: request({ name: 'MacBook', platform: 'mac' }) } as never)).json();
  const header = { [DEVICE_HEADER]: `${created.id}:${created.secret}` };
  await approve(request({}, header), created.id);

  return { id: created.id as string, header };
}

beforeEach(() => {
  mocks.call = null;
});

describe('devices api', () => {
  it('refuses everything without a signed-in user', async () => {
    expect((await register({ request: request({ name: 'x', platform: 'mac' }) } as never)).status).toBe(401);
  });

  it('registers a pending device and shows the secret once', async () => {
    const db = fakeDb();
    as('ada', db);

    const created = await (await register({ request: request({ name: 'MacBook', platform: 'mac' }) } as never)).json();
    const listed = await (await list({ request: request() } as never)).json();

    expect(created.secret).toHaveLength(64);
    expect(listed.devices).toEqual([expect.objectContaining({ id: created.id, state: 'pending' })]);
    expect(JSON.stringify(listed)).not.toContain(created.secret);
    expect(JSON.stringify(db.tables.devices)).not.toContain(created.secret);
    expect(db.tables.devices[0].secret_hash).toBe(secretHashOf(created.secret));
  });

  it('rejects a platform it does not know', async () => {
    as('ada', fakeDb());

    expect((await register({ request: request({ name: 'x', platform: 'amiga' }) } as never)).status).toBe(400);
  });

  it('approves only with the device secret, so the web alone cannot approve', async () => {
    const db = fakeDb();
    as('ada', db);
    const created = await (await register({ request: request({ name: 'MacBook', platform: 'mac' }) } as never)).json();

    expect((await approve(request({}), created.id)).status).toBe(401);
    expect((await approve(request({}, { [DEVICE_HEADER]: `${created.id}:${'0'.repeat(64)}` }), created.id)).status).toBe(401);
    expect(db.tables.devices[0].state).toBe('pending');

    expect((await approve(request({}, { [DEVICE_HEADER]: `${created.id}:${created.secret}` }), created.id)).status).toBe(200);
    expect(db.tables.devices[0].state).toBe('approved');
  });

  it('does not let another user touch a device', async () => {
    const db = fakeDb();
    as('ada', db);
    const { id, header } = await paired(db);

    as('eve', db);

    expect((await link(request({ known: [] }, header), id)).status).toBe(401);
    expect((await revoke({ request: request(), params: { id } } as never)).status).toBe(404);
    expect(db.tables.devices[0].state).toBe('approved');
  });

  it('revokes, and a revoked device can no longer link', async () => {
    const db = fakeDb();
    as('ada', db);
    const { id, header } = await paired(db);

    expect((await revoke({ request: request(), params: { id } } as never)).status).toBe(200);

    expect(db.tables.devices[0].state).toBe('revoked');
    expect((await link(request({ known: [] }, header), id)).status).toBe(401);
  });
});

describe('open on device', () => {
  async function ready() {
    const db = fakeDb({ team_projects: [{ id: PROJECT, org_id: ORG, name: 'shop' }, { id: OTHER_PROJECT, org_id: ORG, name: 'blog' }] });
    as('ada', db);
    const device = await paired(db);
    await link(request({ known: [PROJECT] }, device.header), device.id);

    return { db, ...device };
  }

  it('queues a request the device picks up on its next link, then returns the session', async () => {
    const { id, header } = await ready();

    const queued = await (await openOn({ request: request({ deviceId: id }), params: { id: PROJECT } } as never)).json();
    const pickup = await (await link(request({ known: [PROJECT] }, header), id)).json();

    expect(pickup.requests).toEqual([{ id: queued.requestId, projectId: PROJECT }]);

    await answer(request({ event: 'opened', sessionId: 'ses-1' }, header), id, queued.requestId);
    const status = await (await requestStatus({ request: request(), params: { id: queued.requestId } } as never)).json();

    expect(status).toEqual({ state: 'ready', sessionId: 'ses-1', failure: null });
  });

  it('refuses a project the device never opened', async () => {
    const { id } = await ready();

    const response = await openOn({ request: request({ deviceId: id }), params: { id: OTHER_PROJECT } } as never);

    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('unknown_project');
  });

  it('refuses an offline device', async () => {
    const { db, id } = await ready();
    db.tables.devices[0].last_seen_at = new Date(Date.now() - 10 * 60_000).toISOString();

    const response = await openOn({ request: request({ deviceId: id }), params: { id: PROJECT } } as never);

    expect((await response.json()).error).toBe('offline');
  });

  it('rate limits a user who keeps asking', async () => {
    const { id } = await ready();
    let last = 200;
    for (let i = 0; i < 12; i++) {
      last = (await openOn({ request: request({ deviceId: id }), params: { id: PROJECT } } as never)).status;
    }

    expect(last).toBe(429);
  });

  it('reports a request nobody answered as expired', async () => {
    const { db, id } = await ready();
    const queued = await (await openOn({ request: request({ deviceId: id }), params: { id: PROJECT } } as never)).json();
    db.tables.device_requests[0].created_at = new Date(Date.now() - 5 * 60_000).toISOString();

    const status = await (await requestStatus({ request: request(), params: { id: queued.requestId } } as never)).json();

    expect(status.state).toBe('expired');
  });

  it('keeps a failure message from the device', async () => {
    const { id, header } = await ready();
    const queued = await (await openOn({ request: request({ deviceId: id }), params: { id: PROJECT } } as never)).json();

    await answer(request({ event: 'failed', failure: 'folder moved' }, header), id, queued.requestId);

    expect(await (await requestStatus({ request: request(), params: { id: queued.requestId } } as never)).json()).toEqual({ state: 'failed', sessionId: null, failure: 'folder moved' });
  });
});
