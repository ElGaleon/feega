import { describe, expect, it, vi } from 'vitest';
import { publicDownloads } from './public-downloads';

const RANGE = { preset: '30d', from: '2026-11-06', to: '2026-12-06' } as const;

const RELEASES = [
  { tag_name: 'release-v0.6.1', assets: [{ name: 'feega.vsix', download_count: 9 }] },
  {
    tag_name: 'desktop-v0.6.1',
    assets: [
      { name: 'Feega-mac-arm64.dmg', download_count: 10 },
      { name: 'Feega-mac-arm64.zip', download_count: 7 },
      { name: 'Feega-win-x64.exe', download_count: 20 },
      { name: 'Feega-linux-x64.AppImage', download_count: 3 },
      { name: 'latest.yml', download_count: 99 }
    ]
  },
  { tag_name: 'desktop-v0.6.0', assets: [{ name: 'Feega-mac-x64.dmg', download_count: 4 }] }
];

const MARKETPLACE = { results: [{ extensions: [{ statistics: [{ statisticName: 'install', value: 50 }, { statisticName: 'updateCount', value: 90 }, { statisticName: 'downloadCount', value: 698 }] }] }] };

const respond = (url: string): unknown => {
  if (url.startsWith('https://api.github.com/repos/andreabuttarelli/feega/releases')) {
    return RELEASES;
  }
  if (url.startsWith('https://api.npmjs.org/downloads/point/2026-11-06:2026-12-06/feega')) {
    return { downloads: 10285 };
  }
  if (url === 'https://open-vsx.org/api/AndreaButtarelli/feega') {
    return { downloadCount: 2878 };
  }

  return MARKETPLACE;
};

const source = () => publicDownloads((async (url: string) => ({ ok: true, json: async () => respond(url) })) as unknown as typeof fetch);

describe('public downloads', () => {
  it('sums the installers of the desktop releases and leaves out updater files, zips and the extension', async () => {
    expect(await source().desktop()).toBe(37);
  });

  it('reads npm downloads for the range', async () => {
    expect(await source().npm(RANGE)).toBe(10285);
  });

  it('reads the Open VSX download count', async () => {
    expect(await source().openVsx()).toBe(2878);
  });

  it('reads the Marketplace install count', async () => {
    expect(await source().marketplace()).toBe(50);
  });

  it('throws when a service answers with an error', async () => {
    const failing = publicDownloads((async () => ({ ok: false, status: 403 })) as unknown as typeof fetch);

    await expect(failing.npm(RANGE)).rejects.toThrow('403');
  });

  it('asks the Marketplace with a POST', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => MARKETPLACE }));

    await publicDownloads(fetcher as unknown as typeof fetch).marketplace();

    expect((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].method).toBe('POST');
  });
});
