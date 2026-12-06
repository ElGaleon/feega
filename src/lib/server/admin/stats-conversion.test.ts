import { describe, expect, it, vi } from 'vitest';
import { ANY_CLICK_FILTER, Cta, DIRECT_CLICK_FILTER } from '$lib/admin/conversion-cta';
import type { UsageRow } from '$lib/admin/usage-row';
import type { EventRow, EventsSource } from './events-vercel';
import type { DownloadsSource } from './public-downloads';
import { LandingStatus, loadConversion, type ConversionSources } from './stats-conversion';
import { TrafficStatus, type TrafficRow, type TrafficSource } from './traffic-vercel';

const RANGE = { preset: '7d', from: '2026-12-02', to: '2026-12-04' } as const;

const ok = <Row>(rows: Row[]) => ({ status: TrafficStatus.Ok as const, rows });

const usage = (install: string, event: string, extra: Partial<UsageRow> = {}): UsageRow => ({
  id: `${install}-${event}`,
  created_at: '2026-12-03T10:00:00Z',
  install_id: install,
  session_id: null,
  event,
  ext_version: '0.6.1',
  editor: 'vscode',
  os: 'darwin',
  framework: 'next',
  country: null,
  error_class: null,
  area: null,
  ci: null,
  ...extra
});

const USAGE_ROWS = [
  usage('a', 'install'),
  usage('a', 'opened'),
  usage('a', 'first_edit'),
  usage('b', 'install'),
  usage('b', 'opened'),
  usage('c', 'install'),
  usage('d', 'install', { ci: true }),
  usage('e', 'install')
];

const VISITS: Record<string, TrafficRow[]> = {
  environment: [{ key: 'production', visitors: 1000, pageviews: 1500 }],
  referrerHostname: [
    { key: '', visitors: 600, pageviews: 700 },
    { key: 'l.threads.com', visitors: 300, pageviews: 310 },
    { key: 'Others', visitors: 50, pageviews: 50 }
  ],
  deviceType: [
    { key: 'desktop', visitors: 700, pageviews: 900 },
    { key: 'mobile', visitors: 290, pageviews: 300 },
    { key: 'tablet', visitors: 10, pageviews: 10 }
  ],
  country: [
    { key: 'IT', visitors: 400, pageviews: 500 },
    { key: 'US', visitors: 200, pageviews: 250 }
  ]
};

const EVENT_ROWS: Record<string, EventRow[]> = {
  [`environment|${ANY_CLICK_FILTER}`]: [{ key: 'production', visitors: 50, count: 60 }],
  [`environment|${DIRECT_CLICK_FILTER}`]: [{ key: 'production', visitors: 30, count: 35 }],
  [`referrerHostname|${DIRECT_CLICK_FILTER}`]: [
    { key: '', visitors: 12, count: 14 },
    { key: 'l.threads.com', visitors: 18, count: 21 }
  ],
  [`country|${DIRECT_CLICK_FILTER}`]: [{ key: 'IT', visitors: 20, count: 22 }],
  "eventData/target|eventName eq 'download_click'": [
    { key: 'windows_exe', visitors: 10, count: 10 },
    { key: 'dmg_apple_silicon', visitors: 8, count: 9 },
    { key: 'npx feega', visitors: 2, count: 2 },
    { key: 'download_page', visitors: 20, count: 22 }
  ],
  "eventData/command|eventName eq 'install_copy'": [{ key: 'npx feega', visitors: 4, count: 4 }]
};

const DOWNLOADS: DownloadsSource = { desktop: async () => 56, npm: async () => 10285, openVsx: async () => 2878, marketplace: async () => 50 };

const sources = (overrides: Partial<ConversionSources> = {}): ConversionSources => ({
  traffic: { visits: vi.fn(async (query) => ok(VISITS[query.by] ?? [])) } as unknown as TrafficSource,
  events: { events: vi.fn(async (query) => ok(EVENT_ROWS[`${query.by}|${query.filter}`] ?? [])) } as unknown as EventsSource,
  usage: { since: vi.fn(async () => USAGE_ROWS), excludedInstalls: vi.fn(async () => ['e']) },
  downloads: DOWNLOADS,
  ...overrides
});

const load = (overrides: Partial<ConversionSources> = {}, search = 'device=all') => loadConversion(sources(overrides), RANGE, new URLSearchParams(search));

describe('loadConversion', () => {
  it('counts the funnel from landing visitors to first edit', async () => {
    const { steps, overall } = await load();

    expect(steps?.map((step) => [step.id, step.count])).toEqual([
      ['visitors', 1000],
      ['clickedAny', 50],
      ['clickedDirect', 30],
      ['installs', 3],
      ['opened', 2],
      ['firstEdit', 1]
    ]);
    expect(overall).toBe(0.3);
  });

  it('leaves out bot installs and the installs of internal devices', async () => {
    const { usage: counts } = await load();

    expect(counts.installs).toBe(3);
  });

  it('counts internal devices when the scope asks for everyone', async () => {
    const { usage: counts } = await load({}, 'device=all&internal=include');

    expect(counts.installs).toBe(4);
  });

  it('splits direct clicks by CTA and folds the two npx buttons together', async () => {
    const { ctas } = await load();

    expect(ctas?.find((row) => row.id === Cta.Desktop)).toMatchObject({ visitors: 18, tracked: true });
    expect(ctas?.find((row) => row.id === Cta.Npx)).toMatchObject({ visitors: 6 });
    expect(ctas?.find((row) => row.id === Cta.DownloadPage)).toMatchObject({ visitors: 20 });
  });

  it('marks the CTAs the landing does not track', async () => {
    const { ctas } = await load();

    expect(ctas?.filter((row) => !row.tracked).map((row) => row.id)).toEqual([Cta.ClaudePlugin, Cta.SignUp]);
  });

  it('ranks referrers by visitors with the share that clicked, naming direct traffic', async () => {
    const { referrers } = await load();

    expect(referrers).toEqual([
      { name: 'Direct', visitors: 600, clickers: 12, rate: 2 },
      { name: 'l.threads.com', visitors: 300, clickers: 18, rate: 6 }
    ]);
  });

  it('ranks countries the same way, with no clicks where nobody clicked', async () => {
    const { countries } = await load();

    expect(countries).toEqual([
      { name: 'IT', visitors: 400, clickers: 20, rate: 5 },
      { name: 'US', visitors: 200, clickers: 0, rate: 0 }
    ]);
  });

  it('keeps the usage counts when Vercel has no token', async () => {
    const traffic = { visits: async () => ({ status: TrafficStatus.NoToken }) } as unknown as TrafficSource;
    const events = { events: async () => ({ status: TrafficStatus.NoToken }) } as unknown as EventsSource;

    const data = await load({ traffic, events });

    expect(data).toMatchObject({ landing: LandingStatus.NoToken, steps: null, ctas: null, referrers: null, countries: null });
    expect(data.usage.installs).toBe(3);
  });

  it('reports a failed landing read when events fail', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const events = { events: async () => ({ status: TrafficStatus.Failed }) } as unknown as EventsSource;

    expect((await load({ events })).landing).toBe(LandingStatus.Failed);
    log.mockRestore();
  });

  it('gives the raw download counts and leaves a failed one empty', async () => {
    const downloads = { ...DOWNLOADS, npm: async () => Promise.reject(new Error('down')) };
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect((await load({ downloads })).downloads).toEqual({ desktop: 56, npm: null, openVsx: 2878, marketplace: 50 });
    log.mockRestore();
  });
});

describe('device filter', () => {
  const calls = async (search: string) => {
    const built = sources();
    await loadConversion(built, RANGE, new URLSearchParams(search));

    return {
      visits: (built.traffic.visits as ReturnType<typeof vi.fn>).mock.calls.map(([query]) => query),
      events: (built.events.events as ReturnType<typeof vi.fn>).mock.calls.map(([query]) => query)
    };
  };

  it('asks for desktop on every landing step unless told otherwise', async () => {
    const { visits, events } = await calls('');

    const filtered = [...visits.filter((query) => query.by !== 'deviceType'), ...events];
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((query) => query.filter?.includes("deviceType in ('desktop')"))).toBe(true);
  });

  it('asks for mobile and tablet when the filter says mobile', async () => {
    const { events } = await calls('device=mobile');

    expect(events.every((query) => query.filter?.includes("deviceType in ('mobile','tablet')"))).toBe(true);
  });

  it('asks for no device when the filter says all', async () => {
    const { visits, events } = await calls('device=all');

    expect([...visits, ...events].some((query) => query.filter?.includes('deviceType'))).toBe(false);
  });

  it('gives the mobile share of all visitors whatever the filter', async () => {
    const { visits } = await calls('');
    const share = (await load({}, '')).mobileShare;

    expect(visits.find((query) => query.by === 'deviceType')?.filter).toBeUndefined();
    expect(share).toBe(30);
  });

  it('offers all, desktop and mobile with the chosen one marked and the other params kept', async () => {
    const { devices } = await load({}, 'range=7d&internal=include');

    expect(devices.map((entry) => [entry.id, entry.active])).toEqual([['all', false], ['desktop', true], ['mobile', false]]);
    expect(devices[2].href).toBe('?range=7d&internal=include&device=mobile');
  });

  it('says which device the funnel is for', async () => {
    expect((await load({}, 'device=mobile')).device).toBe('mobile');
  });
});
