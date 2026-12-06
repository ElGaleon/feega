import { describe, expect, it } from 'vitest';
import { DEVICE_TABLE, Device, deviceFilter, mobileShare, parseDevice, withDevice } from './conversion-device';

const params = (search: string) => new URLSearchParams(search);

describe('device table', () => {
  it('lists All, Desktop and Mobile in that order', () => {
    expect(DEVICE_TABLE.map((row) => row.id)).toEqual([Device.All, Device.Desktop, Device.Mobile]);
  });

  it('counts tablets with mobile because nobody downloads Feega on either', () => {
    expect(DEVICE_TABLE.find((row) => row.id === Device.Mobile)?.types).toEqual(['mobile', 'tablet']);
  });
});

describe('parseDevice', () => {
  it('defaults to desktop', () => {
    expect(parseDevice(params(''))).toBe(Device.Desktop);
  });

  it('reads the device from the URL', () => {
    expect(parseDevice(params('device=all'))).toBe(Device.All);
    expect(parseDevice(params('device=mobile'))).toBe(Device.Mobile);
  });

  it('falls back to desktop for a value nobody declared', () => {
    expect(parseDevice(params('device=watch'))).toBe(Device.Desktop);
  });
});

describe('deviceFilter', () => {
  it('has no filter for all devices', () => {
    expect(deviceFilter(Device.All)).toBeUndefined();
  });

  it('asks Vercel for the device types of the choice', () => {
    expect(deviceFilter(Device.Desktop)).toBe("deviceType in ('desktop')");
    expect(deviceFilter(Device.Mobile)).toBe("deviceType in ('mobile','tablet')");
  });
});

describe('withDevice', () => {
  it('leaves a filter alone for all devices', () => {
    expect(withDevice("eventName eq 'a'", Device.All)).toBe("eventName eq 'a'");
  });

  it('adds the device to a filter, keeping an or inside its own brackets', () => {
    expect(withDevice("eventName eq 'a' or eventName eq 'b'", Device.Desktop)).toBe("(eventName eq 'a' or eventName eq 'b') and deviceType in ('desktop')");
  });

  it('filters on the device alone when there is no other filter', () => {
    expect(withDevice(undefined, Device.Mobile)).toBe("deviceType in ('mobile','tablet')");
  });
});

describe('mobileShare', () => {
  it('is the share of visitors on mobile and tablet', () => {
    const rows = [
      { key: 'desktop', visitors: 700, pageviews: 0 },
      { key: 'mobile', visitors: 290, pageviews: 0 },
      { key: 'tablet', visitors: 10, pageviews: 0 }
    ];

    expect(mobileShare(rows)).toBe(30);
  });

  it('has no share without visitors', () => {
    expect(mobileShare([])).toBeNull();
  });
});
