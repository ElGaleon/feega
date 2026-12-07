export enum RequestState {
  Queued = 'queued',
  Ready = 'ready',
  Failed = 'failed',
  Expired = 'expired'
}

export enum RequestEvent {
  Opened = 'opened',
  Failed = 'failed'
}

export const REQUEST_TTL_MS = 60_000;

const OF_EVENT: Record<RequestEvent, RequestState> = {
  [RequestEvent.Opened]: RequestState.Ready,
  [RequestEvent.Failed]: RequestState.Failed
};

export const answerOf = ({ event }: { event: RequestEvent }): RequestState => OF_EVENT[event];

export function stateAt({ state, createdAt }: { state: RequestState; createdAt: string }, nowMs: number): RequestState {
  const lapsed = nowMs - Date.parse(createdAt) > REQUEST_TTL_MS;

  return state === RequestState.Queued && lapsed ? RequestState.Expired : state;
}
