import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deviceCredentials } from './device-credentials';

const scramble = (text: string) => [...text].reverse().join('');
const codec = { encrypt: (text: string) => Buffer.from(scramble(text)), decrypt: (bytes: Buffer) => scramble(bytes.toString()), available: () => true };
const dir = () => mkdtempSync(join(tmpdir(), 'feega-device-'));

describe('deviceCredentials', () => {
  it('keeps the secret encrypted on disk and reads it back after a restart', () => {
    const where = dir();

    deviceCredentials(where, codec).set({ id: 'dev-1', secret: 's3' });

    expect(readFileSync(join(where, 'device.bin')).toString()).not.toContain('"secret"');
    expect(deviceCredentials(where, codec).get()).toEqual({ id: 'dev-1', secret: 's3' });
  });

  it('refuses to write the secret in the clear when the system cannot encrypt', () => {
    const where = dir();

    deviceCredentials(where, { ...codec, available: () => false }).set({ id: 'dev-1', secret: 's3' });

    expect(deviceCredentials(where, codec).get()).toBeNull();
  });

  it('forgets on clear', () => {
    const where = dir();
    const held = deviceCredentials(where, codec);
    held.set({ id: 'dev-1', secret: 's3' });

    held.clear();

    expect(deviceCredentials(where, codec).get()).toBeNull();
  });
});
