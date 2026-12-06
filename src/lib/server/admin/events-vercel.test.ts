import { describe, expect, it, vi } from 'vitest';
import { vercelEvents } from './events-vercel';
import { TrafficStatus } from './traffic-vercel';

const QUERY = { projectId: 'prj_1', by: 'eventData/target', filter: "eventName eq 'download_click'", since: '2026-11-06T00:00:00.000Z', until: '2026-12-06T23:59:59.999Z', limit: 30 } as const;

const FIXTURE = {
  version: 1,
  data: [
    { 'eventData/target': 'windows_exe', visitors: 34, count: 35 },
    { 'eventData/target': 'vs code', visitors: 8, count: 8 }
  ]
};

const json = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

const setup = (respond: () => Response, token: string | null = 'secret-token') => {
  const fetcher = vi.fn(async () => respond());

  return { source: vercelEvents({ token: token ?? undefined, fetcher: fetcher as unknown as typeof fetch, clock: () => 0 }), fetcher };
};

describe('vercel events', () => {
  it('reads visitors and click counts keyed by the dimension asked for', async () => {
    const { source } = setup(() => json(200, FIXTURE));

    expect(await source.events(QUERY)).toEqual({
      status: TrafficStatus.Ok,
      rows: [
        { key: 'windows_exe', visitors: 34, count: 35 },
        { key: 'vs code', visitors: 8, count: 8 }
      ]
    });
  });

  it('asks the events endpoint with the filter and the dimension', async () => {
    const { source, fetcher } = setup(() => json(200, { data: [] }));

    await source.events(QUERY);

    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe('https://api.vercel.com/v1/query/web-analytics/events/aggregate');
    expect(Object.fromEntries(parsed.searchParams)).toMatchObject({ projectId: 'prj_1', by: 'eventData/target', filter: QUERY.filter, limit: '30' });
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-token');
  });

  it('does not call Vercel without a token', async () => {
    const { source, fetcher } = setup(() => json(200, FIXTURE), null);

    expect(await source.events(QUERY)).toEqual({ status: TrafficStatus.NoToken });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('reports a failure on any other error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { source } = setup(() => json(403, { error: { code: 'forbidden' } }));

    expect(await source.events(QUERY)).toEqual({ status: TrafficStatus.Failed });
    log.mockRestore();
  });
});
