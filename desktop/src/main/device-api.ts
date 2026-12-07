import { RequestEvent } from '../../../packages/devices/src/request';
import type { Platform } from '../../../packages/devices/src/device';
import { LinkEnd, type Answer, type Credentials, type DeviceApi } from './device-link';

type Deps = { base: string; token: () => Promise<string | null>; fetch?: typeof fetch };

const DEVICE_HEADER = 'x-feega-device';
const REFUSED = 'device_unauthorized';
const HTTP_UNAUTHORIZED = 401;

export function httpDeviceApi({ base, token, fetch: send = fetch }: Deps): DeviceApi {
  async function call(path: string, body: unknown, creds?: Credentials) {
    const bearer = await token();
    if (!bearer) {
      throw new Error('signed out');
    }

    const response = await send(`${base}/api/v1/devices${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${bearer}`, 'content-type': 'application/json', ...(creds && { [DEVICE_HEADER]: `${creds.id}:${creds.secret}` }) },
      body: JSON.stringify(body)
    });

    return { status: response.status, ok: response.ok, body: (await response.json().catch(() => ({}))) as Record<string, unknown> };
  }

  const failed = (what: string, status: number) => new Error(`${what} failed (${status})`);

  const bodyOf = (answer: Answer) => (answer.event === RequestEvent.Opened ? { event: answer.event, sessionId: answer.sessionId } : { event: answer.event, failure: answer.failure });

  return {
    register: async (name: string, platform: Platform) => {
      const done = await call('', { name, platform });
      if (!done.ok) {
        throw failed('register', done.status);
      }

      return { id: done.body.id as string, secret: done.body.secret as string };
    },
    approve: async (id, secret) => {
      const done = await call(`/${id}/approve`, {}, { id, secret });
      if (!done.ok) {
        throw failed('approve', done.status);
      }
    },
    link: async (creds, known) => {
      const done = await call(`/${creds.id}/link`, { known }, creds);
      if (done.status === HTTP_UNAUTHORIZED && done.body.error === REFUSED) {
        return LinkEnd.Refused;
      }
      if (!done.ok) {
        throw failed('link', done.status);
      }

      return { requests: done.body.requests as { id: string; projectId: string }[] };
    },
    answer: async (creds, requestId, answer) => {
      const done = await call(`/${creds.id}/requests/${requestId}`, bodyOf(answer), creds);
      if (!done.ok) {
        throw failed('answer', done.status);
      }
    }
  };
}
