import { describe, expect, it } from 'vitest';
import { REQUEST_TTL_MS, RequestEvent, RequestState, answerOf, stateAt } from './request';

const T0 = Date.parse('2026-12-07T10:00:00Z');
const queued = { state: RequestState.Queued, createdAt: new Date(T0).toISOString() };

describe('request lifecycle', () => {
  it('expires a request nobody answered, so a late device does not open a project hours later', () => {
    expect(stateAt(queued, T0 + REQUEST_TTL_MS - 1)).toBe(RequestState.Queued);
    expect(stateAt(queued, T0 + REQUEST_TTL_MS + 1)).toBe(RequestState.Expired);
  });

  it('keeps an answered request answered however late it is read', () => {
    const ready = { ...queued, state: RequestState.Ready };

    expect(stateAt(ready, T0 + 10 * REQUEST_TTL_MS)).toBe(RequestState.Ready);
  });

  it('turns a device answer into a state', () => {
    expect(answerOf({ event: RequestEvent.Opened })).toBe(RequestState.Ready);
    expect(answerOf({ event: RequestEvent.Failed })).toBe(RequestState.Failed);
  });
});
