import { describe, expect, it } from 'vitest';
import { DEVICE_SHARE_ENV, deviceShareWanted, shareLineOf, shareLine } from './device-share';

describe('device share', () => {
  it('is wanted only when the desktop app asks for it', () => {
    expect(deviceShareWanted({ [DEVICE_SHARE_ENV]: '1' })).toBe(true);
    expect(deviceShareWanted({})).toBe(false);
    expect(deviceShareWanted({ [DEVICE_SHARE_ENV]: '0' })).toBe(false);
  });

  it('prints the session on one line the desktop app reads back', () => {
    expect(shareLineOf(shareLine({ id: 'abc123', url: 'https://x.feega.link/s/abc123' }))).toEqual({ id: 'abc123', url: 'https://x.feega.link/s/abc123' });
  });

  it('ignores every other line', () => {
    expect(shareLineOf('feega: share live')).toBeNull();
    expect(shareLineOf('feega: editor ready on http://127.0.0.1:4100/')).toBeNull();
  });
});
