import { AdminPage } from '$lib/admin/pages';
import { env } from '$env/dynamic/private';
import { vercelEvents } from './events-vercel';
import { pageCache } from './page-cache';
import { publicDownloads } from './public-downloads';
import type { StatsRange } from './stats-range';
import { loadErrors } from './stats-errors';
import { loadConversion, type ConversionSources } from './stats-conversion';
import { loadFunnel } from './stats-funnel';
import { loadSources } from './stats-sources';
import { TRAFFIC_TOKEN_ENV } from './traffic-sites';
import { vercelTraffic } from './traffic-vercel';
import { memoizeSource } from './ttl-cache';
import { usageRowsDb } from './usage-rows-db';

const SOURCE_TTL_MS = 60_000;

const rows = memoizeSource(usageRowsDb, SOURCE_TTL_MS);
const cached = pageCache();

const DOWNLOADS_TTL_MS = 10 * 60_000;

const downloads = memoizeSource(publicDownloads(fetch), DOWNLOADS_TTL_MS);

let landing: Pick<ConversionSources, 'traffic' | 'events'> | null = null;

const landingSources = () => {
  const options = { token: env[TRAFFIC_TOKEN_ENV], fetcher: fetch };
  landing ??= { traffic: vercelTraffic(options), events: vercelEvents(options) };

  return landing;
};

type Event = { parent: () => Promise<{ range: StatsRange }>; url: URL };

export const funnelPageLoad = async ({ parent, url }: Event) => {
  const { range } = await parent();

  return cached(AdminPage.Funnel, range, url.search, () => loadFunnel(rows, range, url.searchParams));
};

export const errorsPageLoad = async ({ parent, url }: Event) => {
  const { range } = await parent();

  return cached(AdminPage.Errors, range, url.search, async () => ({ ...(await loadErrors(rows, range, url.searchParams)), range }));
};

export const sourcesPageLoad = async ({ parent, url }: Event) => {
  const { range } = await parent();

  return cached(AdminPage.Sources, range, url.search, async () => ({ ...(await loadSources(rows, range, url.searchParams)), range }));
};

export const conversionPageLoad = async ({ parent, url }: Event) => {
  const { range } = await parent();

  return cached(AdminPage.Conversion, range, url.search, async () => ({
    ...(await loadConversion({ ...landingSources(), usage: rows, downloads }, range, url.searchParams)),
    range
  }));
};

export const timelineSource = rows;
