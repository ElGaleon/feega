import { RequestState } from '../../../packages/devices/src/request';

export enum Opened {
  Ready = 'ready',
  Refused = 'refused'
}

export type OpenResult = { outcome: Opened.Ready; sessionId: string } | { outcome: Opened.Refused; reason: string };

type Ask = { projectId: string; deviceId: string; send: (url: string, init?: RequestInit) => Promise<Response>; wait: (ms: number) => Promise<void> };

const LOOK_EVERY_MS = 1000;
const MAX_LOOKS = 60;
const NO_ANSWER = 'no_answer';

const refused = (reason: string): OpenResult => ({ outcome: Opened.Refused, reason });

export async function openOnDevice({ projectId, deviceId, send, wait }: Ask): Promise<OpenResult> {
  const asked = await send(`/app/devices/open/${projectId}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deviceId }) });
  const body = (await asked.json()) as { requestId?: string; error?: string };
  if (!asked.ok || !body.requestId) {
    return refused(body.error ?? 'refused');
  }

  for (let look = 0; look < MAX_LOOKS; look++) {
    await wait(LOOK_EVERY_MS);
    const status = (await (await send(`/app/devices/requests/${body.requestId}`)).json()) as { state: RequestState; sessionId?: string; failure?: string };
    if (status.state === RequestState.Ready && status.sessionId) {
      return { outcome: Opened.Ready, sessionId: status.sessionId };
    }
    if (status.state === RequestState.Failed) {
      return refused(status.failure ?? 'failed');
    }
    if (status.state === RequestState.Expired) {
      return refused(NO_ANSWER);
    }
  }

  return refused(NO_ANSWER);
}
