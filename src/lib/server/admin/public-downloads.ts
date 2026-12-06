import type { StatsRange } from './stats-range';

export type DownloadsSource = {
  desktop: () => Promise<number>;
  npm: (range: StatsRange) => Promise<number>;
  openVsx: () => Promise<number>;
  marketplace: () => Promise<number>;
};

type Release = { tag_name: string; assets: { name: string; download_count: number }[] };

type Json = (url: string, init?: RequestInit) => Promise<unknown>;

const RELEASES_URL = 'https://api.github.com/repos/andreabuttarelli/feega/releases?per_page=100';
const NPM_URL = 'https://api.npmjs.org/downloads/point';
const NPM_PACKAGE = 'feega';
const OPEN_VSX_URL = 'https://open-vsx.org/api/AndreaButtarelli/feega';
const MARKETPLACE_URL = 'https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery';
const MARKETPLACE_ID = 'andreabuttarelli.feega';
const MARKETPLACE_ID_FILTER = 7;
const MARKETPLACE_STATISTICS_FLAG = 256;
const DESKTOP_TAG = 'desktop-v';
const INSTALLER = /\.(dmg|exe|AppImage)$/;

const jsonFrom = (fetcher: typeof fetch): Json => async (url, init) => {
  const response = await fetcher(url, init);

  if (!response.ok) {
    throw new Error(`${new URL(url).hostname} answered ${response.status}`);
  }

  return response.json();
};

const installerDownloads = (releases: Release[]) =>
  releases
    .filter((release) => release.tag_name.startsWith(DESKTOP_TAG))
    .flatMap((release) => release.assets)
    .filter((asset) => INSTALLER.test(asset.name))
    .reduce((sum, asset) => sum + asset.download_count, 0);

const marketplaceQuery = () => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json;api-version=3.0-preview.1' },
  body: JSON.stringify({ filters: [{ criteria: [{ filterType: MARKETPLACE_ID_FILTER, value: MARKETPLACE_ID }] }], flags: MARKETPLACE_STATISTICS_FLAG })
});

type MarketplaceBody = { results: { extensions: { statistics: { statisticName: string; value: number }[] }[] }[] };

const installStatistic = (body: MarketplaceBody) => body.results[0].extensions[0].statistics.find((statistic) => statistic.statisticName === 'install')?.value ?? 0;

export function publicDownloads(fetcher: typeof fetch): DownloadsSource {
  const json = jsonFrom(fetcher);

  return {
    desktop: async () => installerDownloads((await json(RELEASES_URL)) as Release[]),
    npm: async (range) => ((await json(`${NPM_URL}/${range.from}:${range.to}/${NPM_PACKAGE}`)) as { downloads: number }).downloads,
    openVsx: async () => ((await json(OPEN_VSX_URL)) as { downloadCount: number }).downloadCount,
    marketplace: async () => installStatistic((await json(MARKETPLACE_URL, marketplaceQuery())) as MarketplaceBody)
  };
}
