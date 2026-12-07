import { describe, expect, it } from 'vitest';
import { Platform } from '../../../packages/devices/src/device';
import { consentOptions, platformOf } from './device-identity';

describe('device identity', () => {
  it('names the platform the way the account stores it', () => {
    expect(platformOf('darwin')).toBe(Platform.Mac);
    expect(platformOf('win32')).toBe(Platform.Windows);
    expect(platformOf('linux')).toBe(Platform.Linux);
    expect(platformOf('freebsd')).toBe(Platform.Linux);
  });

  it('asks in plain words, names this computer and what the account can do with it', () => {
    const options = consentOptions('MacBook');

    expect(options.message).toBe('Use MacBook as a host for your Feega projects?');
    expect(options.detail).toContain('open the projects you already opened here');
    expect(options.detail).toContain('Revoke');
    expect(options.buttons).toEqual(['Allow', 'Not now']);
  });
});
