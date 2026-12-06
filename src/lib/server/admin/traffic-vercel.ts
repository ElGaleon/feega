import { VERCEL_TEAM_ID } from './traffic-sites';

export enum TrafficStatus {
  Ok = 'ok',
  Disabled = 'disabled',
  Failed = 'failed',
  NoToken = 'no-token'
}

export type TrafficDim = 'week' | 'requestPath' | 'referrerHostname' | 'country' | 'deviceType' | 'environment';

export type VercelQuery = { projectId: string; by: string; since: string; until: string; limit?: number; filter?: string };

export type TrafficQuery = VercelQuery & { by: TrafficDim };

export type TrafficRow = { key: string; visitors: number; pageviews: number };

export type VercelResult<Row> = { status: TrafficStatus.Ok; rows: Row[] } | { status: TrafficStatus.Disabled | TrafficStatus.Failed | TrafficStatus.NoToken };

export type TrafficResult = VercelResult<TrafficRow>;

export type TrafficSource = { visits: (query: TrafficQuery) => Promise<TrafficResult> };

export type RawRow = Record<string, string | number | undefined> & { visitors: number };

export type VercelOptions = { token: string | undefined; fetcher: typeof fetch; clock?: () => number };

type Reader<Row> = { endpoint: string; shape: (key: string, row: RawRow) => Row };

const API = 'https://api.vercel.com/v1/query/web-analytics';
const CACHE_MS = 10 * 60_000;
const BAD_REQUEST = 400;
const WEEK_KEY = 'timestamp';
const DISABLED_CODE = 'web_analytics_not_enabled';

const keyOf = (query: VercelQuery, row: RawRow) => String(row[query.by === 'week' ? WEEK_KEY : query.by] ?? '');

function urlOf(endpoint: string, query: VercelQuery) {
  const params = new URLSearchParams({ projectId: query.projectId, teamId: VERCEL_TEAM_ID, by: query.by, since: query.since, until: query.until });
  if (query.limit) {
    params.set('limit', String(query.limit));
  }
  if (query.filter) {
    params.set('filter', query.filter);
  }

  return `${API}/${endpoint}/aggregate?${params}`;
}

async function read<Row>(url: string, query: VercelQuery, token: string, fetcher: typeof fetch, reader: Reader<Row>): Promise<VercelResult<Row>> {
  const response = await fetcher(url, { headers: { Authorization: `Bearer ${token}` } });
  const body = (await response.json()) as { data?: RawRow[]; error?: { code?: string } };

  if (response.ok) {
    return { status: TrafficStatus.Ok, rows: (body.data ?? []).map((row) => reader.shape(keyOf(query, row), row)) };
  }
  if (response.status === BAD_REQUEST && body.error?.code === DISABLED_CODE) {
    return { status: TrafficStatus.Disabled };
  }

  throw new Error(`vercel analytics ${response.status} ${body.error?.code ?? ''}`);
}

export function vercelQuery<Row>({ token, fetcher, clock = Date.now }: VercelOptions, reader: Reader<Row>) {
  const cache = new Map<string, { at: number; value: Promise<VercelResult<Row>> }>();

  async function fetched(url: string, query: VercelQuery, secret: string): Promise<VercelResult<Row>> {
    try {
      return await read(url, query, secret, fetcher, reader);
    } catch (error) {
      console.error('admin traffic: read failed', error instanceof Error ? error.message : 'unknown');
      cache.delete(url);

      return { status: TrafficStatus.Failed };
    }
  }

  return (query: VercelQuery): Promise<VercelResult<Row>> => {
    if (!token) {
      return Promise.resolve({ status: TrafficStatus.NoToken });
    }

    const url = urlOf(reader.endpoint, query);
    const hit = cache.get(url);
    if (hit && clock() - hit.at <= CACHE_MS) {
      return hit.value;
    }

    const value = fetched(url, query, token);
    cache.set(url, { at: clock(), value });

    return value;
  };
}

export const vercelTraffic = (options: VercelOptions): TrafficSource => ({
  visits: vercelQuery(options, { endpoint: 'visits', shape: (key, row) => ({ key, visitors: row.visitors, pageviews: Number(row.pageviews) }) })
});
