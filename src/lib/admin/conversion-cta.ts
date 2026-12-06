export enum Cta {
  Desktop = 'desktop',
  Npx = 'npx',
  VsCode = 'vscode',
  Cursor = 'cursor',
  Windsurf = 'windsurf',
  OpenVsx = 'openvsx',
  DownloadPage = 'download_page',
  ClaudePlugin = 'claude_plugin',
  SignUp = 'sign_up'
}

export enum CtaReach {
  Direct = 'direct',
  Intermediate = 'intermediate',
  NotTracked = 'not-tracked'
}

export type ClickSource = { event: string; prop: string };

type Click = ClickSource & { values: readonly string[] };

type CtaRow = { id: Cta; label: string; reach: CtaReach; clicks: readonly Click[] };

const DOWNLOAD: ClickSource = { event: 'download_click', prop: 'target' };
const COPY: ClickSource = { event: 'install_copy', prop: 'command' };

export const CTA_TABLE: readonly CtaRow[] = [
  { id: Cta.Desktop, label: 'Desktop download', reach: CtaReach.Direct, clicks: [{ ...DOWNLOAD, values: ['dmg_apple_silicon', 'dmg_intel', 'windows_exe', 'linux_appimage'] }] },
  { id: Cta.Npx, label: 'npx feega', reach: CtaReach.Direct, clicks: [{ ...DOWNLOAD, values: ['npx feega'] }, { ...COPY, values: ['npx feega'] }] },
  { id: Cta.VsCode, label: 'VS Code', reach: CtaReach.Direct, clicks: [{ ...DOWNLOAD, values: ['vs code'] }] },
  { id: Cta.Cursor, label: 'Cursor', reach: CtaReach.Direct, clicks: [{ ...DOWNLOAD, values: ['cursor'] }] },
  { id: Cta.Windsurf, label: 'Windsurf', reach: CtaReach.Direct, clicks: [{ ...DOWNLOAD, values: ['windsurf'] }] },
  { id: Cta.OpenVsx, label: 'VSCodium / Open VSX', reach: CtaReach.Direct, clicks: [{ ...DOWNLOAD, values: ['vscodium / open vsx'] }] },
  { id: Cta.DownloadPage, label: 'Link to the download page', reach: CtaReach.Intermediate, clicks: [{ ...DOWNLOAD, values: ['download_page'] }] },
  { id: Cta.ClaudePlugin, label: 'Claude plugin', reach: CtaReach.NotTracked, clicks: [] },
  { id: Cta.SignUp, label: 'Sign up', reach: CtaReach.NotTracked, clicks: [] }
];

const dimension = (source: ClickSource) => `eventData/${source.prop}`;

const sameSource = (a: ClickSource, b: ClickSource) => a.event === b.event && a.prop === b.prop;

export const CLICK_SOURCES: readonly ClickSource[] = CTA_TABLE.flatMap((row) => row.clicks).reduce<ClickSource[]>(
  (sources, click) => (sources.some((source) => sameSource(source, click)) ? sources : [...sources, { event: click.event, prop: click.prop }]),
  []
);

export const clickDimension = dimension;

export const ctaOf = (event: string, value: string): Cta | null => CTA_TABLE.find((row) => row.clicks.some((click) => click.event === event && click.values.includes(value)))?.id ?? null;

const quoted = (values: readonly string[]) => values.map((value) => `'${value}'`);

const intermediateValues = (source: ClickSource) =>
  CTA_TABLE.filter((row) => row.reach === CtaReach.Intermediate)
    .flatMap((row) => row.clicks)
    .filter((click) => sameSource(click, source))
    .flatMap((click) => click.values);

function directClause(source: ClickSource) {
  const skipped = intermediateValues(source);
  const event = `eventName eq '${source.event}'`;

  return skipped.length ? `(${event} and ${dimension(source)} ne ${quoted(skipped)[0]})` : event;
}

export const ANY_CLICK_FILTER = `eventName in (${quoted(CLICK_SOURCES.map((source) => source.event)).join(',')})`;

export const DIRECT_CLICK_FILTER = CLICK_SOURCES.map(directClause).join(' or ');
