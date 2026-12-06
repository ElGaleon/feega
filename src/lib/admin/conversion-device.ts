import { rate } from './conversion';

export enum Device {
  All = 'all',
  Desktop = 'desktop',
  Mobile = 'mobile'
}

type DeviceRow = { id: Device; label: string; types: readonly string[] };

export const DEVICE_PARAM = 'device';

export const DEFAULT_DEVICE = Device.Desktop;

export const DEVICE_TABLE: readonly DeviceRow[] = [
  { id: Device.All, label: 'All', types: [] },
  { id: Device.Desktop, label: 'Desktop', types: ['desktop'] },
  { id: Device.Mobile, label: 'Mobile', types: ['mobile', 'tablet'] }
];

const typesOf = (device: Device) => DEVICE_TABLE.find((row) => row.id === device)?.types ?? [];

export const parseDevice = (params: URLSearchParams): Device => DEVICE_TABLE.find((row) => row.id === params.get(DEVICE_PARAM))?.id ?? DEFAULT_DEVICE;

export function deviceFilter(device: Device): string | undefined {
  const types = typesOf(device);

  return types.length ? `deviceType in (${types.map((type) => `'${type}'`).join(',')})` : undefined;
}

export function withDevice(filter: string | undefined, device: Device): string | undefined {
  const own = deviceFilter(device);

  if (!own) {
    return filter;
  }

  return filter ? `(${filter}) and ${own}` : own;
}

export function mobileShare(rows: { key: string; visitors: number }[]): number | null {
  const mobile = typesOf(Device.Mobile);
  const total = rows.reduce((sum, row) => sum + row.visitors, 0);

  return rate(
    rows.filter((row) => mobile.includes(row.key)).reduce((sum, row) => sum + row.visitors, 0),
    total
  );
}
