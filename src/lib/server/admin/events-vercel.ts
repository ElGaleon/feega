import { vercelQuery, type VercelOptions, type VercelQuery, type VercelResult } from './traffic-vercel';

export type EventRow = { key: string; visitors: number; count: number };

export type EventsSource = { events: (query: VercelQuery) => Promise<VercelResult<EventRow>> };

export const vercelEvents = (options: VercelOptions): EventsSource => ({
  events: vercelQuery(options, { endpoint: 'events', shape: (key, row) => ({ key, visitors: row.visitors, count: Number(row.count) }) })
});
