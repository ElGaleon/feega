import { describe, expect, it } from 'vitest';
import { Opened, openOnDevice } from './device-open';

type Reply = { status?: number; body: unknown };

function sender(replies: Reply[]) {
  const calls: string[] = [];
  const send = async (url: string) => {
    calls.push(url);
    const reply = replies.shift() as Reply;

    return { ok: (reply.status ?? 200) < 400, status: reply.status ?? 200, json: async () => reply.body } as Response;
  };

  return { send, calls };
}

const NO_WAIT = async () => undefined;

describe('openOnDevice', () => {
  it('asks the device, then follows the request until the session is ready', async () => {
    const { send, calls } = sender([{ body: { requestId: 'r1' } }, { body: { state: 'queued' } }, { body: { state: 'ready', sessionId: 'ses-1' } }]);

    const result = await openOnDevice({ projectId: 'p1', deviceId: 'd1', send, wait: NO_WAIT });

    expect(result).toEqual({ outcome: Opened.Ready, sessionId: 'ses-1' });
    expect(calls).toEqual(['/app/devices/open/p1', '/app/devices/requests/r1', '/app/devices/requests/r1']);
  });

  it('says why the device refused, so the page can offer Cloud instead', async () => {
    const { send } = sender([{ status: 409, body: { error: 'offline' } }]);

    expect(await openOnDevice({ projectId: 'p1', deviceId: 'd1', send, wait: NO_WAIT })).toEqual({ outcome: Opened.Refused, reason: 'offline' });
  });

  it('reports a device failure and an expired request as fallbacks', async () => {
    const failed = sender([{ body: { requestId: 'r1' } }, { body: { state: 'failed', failure: 'folder moved' } }]);
    const expired = sender([{ body: { requestId: 'r1' } }, { body: { state: 'expired' } }]);

    expect(await openOnDevice({ projectId: 'p1', deviceId: 'd1', send: failed.send, wait: NO_WAIT })).toEqual({ outcome: Opened.Refused, reason: 'folder moved' });
    expect(await openOnDevice({ projectId: 'p1', deviceId: 'd1', send: expired.send, wait: NO_WAIT })).toEqual({ outcome: Opened.Refused, reason: 'no_answer' });
  });

  it('gives up after a bounded number of looks', async () => {
    const replies = [{ body: { requestId: 'r1' } }, ...Array.from({ length: 100 }, () => ({ body: { state: 'queued' } }))];

    expect(await openOnDevice({ projectId: 'p1', deviceId: 'd1', send: sender(replies).send, wait: NO_WAIT })).toEqual({ outcome: Opened.Refused, reason: 'no_answer' });
  });
});
