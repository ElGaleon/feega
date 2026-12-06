import { buildSteps, overallRate, rate } from '$lib/admin/conversion';
import { ANY_CLICK_FILTER, CLICK_SOURCES, CTA_TABLE, CtaReach, DIRECT_CLICK_FILTER, clickDimension, ctaOf, type Cta } from '$lib/admin/conversion-cta';
import { DEVICE_PARAM, DEVICE_TABLE, mobileShare, parseDevice, withDevice, type Device } from '$lib/admin/conversion-device';
import { Step } from '$lib/admin/funnel-steps';
import type { EventRow, EventsSource } from './events-vercel';
import type { DownloadsSource } from './public-downloads';
import type { StatsRange } from './stats-range';
import { loadFunnel } from './stats-funnel';
import { END_OF_DAY, START_OF_DAY } from './stats-traffic';
import { SITES, Site } from './traffic-sites';
import { TrafficStatus, type TrafficDim, type TrafficRow, type TrafficSource, type VercelResult } from './traffic-vercel';
import type { UsageRowSource } from './usage-rows';

export enum LandingStatus {
  Ok = 'ok',
  NoToken = 'no-token',
  Failed = 'failed'
}

export type ConversionSources = { traffic: TrafficSource; events: EventsSource; usage: Pick<UsageRowSource, 'since' | 'excludedInstalls'>; downloads: DownloadsSource };

type Counts = { visitors: number; clickedAny: number; clickedDirect: number };

type Landing = { mobileShare: number | null; counts: Counts; ctas: CtaLine[]; referrers: ConversionRow[]; countries: ConversionRow[] };

export type CtaLine = { id: Cta; label: string; reach: CtaReach; tracked: boolean; visitors: number; clicks: number; ofVisitors: number | null };

export type ConversionRow = { name: string; visitors: number; clickers: number; rate: number | null };

const LANDING = SITES.find((site) => site.id === Site.Landing) as (typeof SITES)[number];
const LIST_LIMIT = 50;
const TOP_ROWS = 10;
const OVERALL: TrafficDim = 'environment';
const REFERRER: TrafficDim = 'referrerHostname';
const COUNTRY: TrafficDim = 'country';
const DEVICE_TYPE: TrafficDim = 'deviceType';
const OTHERS = 'Others';
const DIRECT = 'Direct';
const UNKNOWN = 'Unknown';

const NAMES: Record<string, (key: string) => string> = { [REFERRER]: (key) => key || DIRECT, [COUNTRY]: (key) => key || UNKNOWN };

const totalOf = (rows: { visitors: number }[]) => rows.reduce((sum, row) => sum + row.visitors, 0);

function rowsOf<Row>(results: VercelResult<Row>[]): Row[][] | LandingStatus {
  if (results.every((result) => result.status === TrafficStatus.NoToken)) {
    return LandingStatus.NoToken;
  }

  const failed = results.some((result) => result.status !== TrafficStatus.Ok);

  return failed ? LandingStatus.Failed : results.map((result) => (result.status === TrafficStatus.Ok ? result.rows : []));
}

function ctaLines(clicks: Map<Cta, { visitors: number; clicks: number }>, visitors: number): CtaLine[] {
  return CTA_TABLE.map((row) => {
    const own = clicks.get(row.id) ?? { visitors: 0, clicks: 0 };

    return { id: row.id, label: row.label, reach: row.reach, tracked: row.reach !== CtaReach.NotTracked, ...own, ofVisitors: rate(own.visitors, visitors) };
  });
}

function foldClicks(sources: typeof CLICK_SOURCES, answers: EventRow[][]) {
  const clicks = new Map<Cta, { visitors: number; clicks: number }>();

  sources.forEach((source, index) => {
    for (const row of answers[index]) {
      const id = ctaOf(source.event, row.key);
      if (!id) {
        continue;
      }

      const own = clicks.get(id) ?? { visitors: 0, clicks: 0 };
      clicks.set(id, { visitors: own.visitors + row.visitors, clicks: own.clicks + row.count });
    }
  });

  return clicks;
}

function joined(by: string, visits: TrafficRow[], clicks: EventRow[]): ConversionRow[] {
  const clickersOf = new Map(clicks.map((row) => [row.key, row.visitors]));

  return visits
    .filter((row) => row.key !== OTHERS)
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, TOP_ROWS)
    .map((row) => {
      const clickers = clickersOf.get(row.key) ?? 0;

      return { name: NAMES[by](row.key), visitors: row.visitors, clickers, rate: rate(clickers, row.visitors) };
    });
}

async function landing(sources: ConversionSources, range: StatsRange, device: Device): Promise<Landing | LandingStatus> {
  const window = { projectId: LANDING.projectId, since: `${range.from}${START_OF_DAY}`, until: `${range.to}${END_OF_DAY}` };
  const visits = (by: TrafficDim) => sources.traffic.visits({ ...window, by, filter: withDevice(undefined, device), limit: LIST_LIMIT });
  const events = (by: string, filter: string) => sources.events.events({ ...window, by, filter: withDevice(filter, device), limit: LIST_LIMIT });

  const asked = await Promise.all([
    visits(OVERALL),
    visits(REFERRER),
    visits(COUNTRY),
    sources.traffic.visits({ ...window, by: DEVICE_TYPE, limit: LIST_LIMIT }),
    events(OVERALL, ANY_CLICK_FILTER),
    events(OVERALL, DIRECT_CLICK_FILTER),
    events(REFERRER, DIRECT_CLICK_FILTER),
    events(COUNTRY, DIRECT_CLICK_FILTER),
    ...CLICK_SOURCES.map((source) => events(clickDimension(source), `eventName eq '${source.event}'`))
  ]);

  const traffic = rowsOf(asked.slice(0, 4) as VercelResult<TrafficRow>[]);
  const clicks = rowsOf(asked.slice(4) as VercelResult<EventRow>[]);

  if (typeof traffic === 'string' || typeof clicks === 'string') {
    return [traffic, clicks].find((answer) => typeof answer === 'string') as LandingStatus;
  }

  const [overall, referrers, countries, devices] = traffic;
  const [any, direct, directReferrers, directCountries, ...perSource] = clicks;
  const visitors = totalOf(overall);

  return {
    mobileShare: mobileShare(devices),
    counts: { visitors, clickedAny: totalOf(any), clickedDirect: totalOf(direct) },
    ctas: ctaLines(foldClicks(CLICK_SOURCES, perSource), visitors),
    referrers: joined(REFERRER, referrers, directReferrers),
    countries: joined(COUNTRY, countries, directCountries)
  };
}

async function usageCounts(source: ConversionSources['usage'], range: StatsRange, params: URLSearchParams) {
  const { funnel, internal } = await loadFunnel(source, range, params);
  const reached = (step: Step) => funnel.details[step]?.count ?? 0;

  return { counts: { installs: funnel.total, opened: reached(Step.Opened), firstEdit: reached(Step.FirstEdit) }, internal };
}

async function settled(name: string, read: () => Promise<number>) {
  try {
    return await read();
  } catch (error) {
    console.error(`admin conversion: ${name} failed`, error instanceof Error ? error.message : 'unknown');

    return null;
  }
}

const downloadsOf = async (source: DownloadsSource, range: StatsRange) => {
  const [desktop, npm, openVsx, marketplace] = await Promise.all([
    settled('desktop', source.desktop),
    settled('npm', () => source.npm(range)),
    settled('open vsx', source.openVsx),
    settled('marketplace', source.marketplace)
  ]);

  return { desktop, npm, openVsx, marketplace };
};

function devicesOf(params: URLSearchParams, chosen: Device) {
  return DEVICE_TABLE.map((entry) => {
    const next = new URLSearchParams(params);
    next.set(DEVICE_PARAM, entry.id);

    return { id: entry.id, label: entry.label, active: entry.id === chosen, href: `?${next}` };
  });
}

export async function loadConversion(sources: ConversionSources, range: StatsRange, params: URLSearchParams) {
  const device = parseDevice(params);
  const [web, own, downloads] = await Promise.all([landing(sources, range, device), usageCounts(sources.usage, range, params), downloadsOf(sources.downloads, range)]);
  const read = typeof web === 'string' ? null : web;
  const counts = read && { ...read.counts, ...own.counts };

  return {
    device,
    devices: devicesOf(params, device),
    mobileShare: read?.mobileShare ?? null,
    landing: read ? LandingStatus.Ok : (web as LandingStatus),
    steps: counts ? buildSteps(counts) : null,
    overall: counts ? overallRate(counts) : null,
    usage: own.counts,
    ctas: read?.ctas ?? null,
    referrers: read?.referrers ?? null,
    countries: read?.countries ?? null,
    downloads,
    internal: own.internal
  };
}
