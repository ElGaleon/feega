import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Credentials } from './device-link';

export type Codec = { encrypt: (text: string) => Buffer; decrypt: (bytes: Buffer) => string; available: () => boolean };

const FILE = 'device.bin';
const OWNER_ONLY = 0o600;

export function deviceCredentials(userData: string, codec: Codec) {
  const path = join(userData, FILE);

  return {
    get: (): Credentials | null => {
      try {
        return JSON.parse(codec.decrypt(readFileSync(path)));
      } catch {
        return null;
      }
    },
    set: (creds: Credentials): void => {
      if (!codec.available()) {
        return;
      }
      mkdirSync(userData, { recursive: true });
      writeFileSync(path, codec.encrypt(JSON.stringify(creds)), { mode: OWNER_ONLY });
    },
    clear: (): void => rmSync(path, { force: true })
  };
}
