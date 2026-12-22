import { describe, expect, it } from 'vitest';
import type { AccessKeys } from './access-keys';
import { KeySource, Outcome, penpotCredentials } from './credentials';

const INSTANCE = 'https://penpot.acme.test';
const FILE = '22222222-2222-4222-8222-222222222222';

function memoryKeys(start: Record<string, string> = {}): AccessKeys & { all: Record<string, string> } {
  const all = { ...start };

  return { all, get: (base) => all[base] ?? null, set: (base, key) => void (all[base] = key), drop: (base) => void delete all[base] };
}

const credentialsOf = (vars: Record<string, string>, keys = memoryKeys()) => ({ keys, credentials: penpotCredentials({ vars: async () => vars, keys }) });

describe('penpotCredentials', () => {
  it('reads the instance and the file link from PENPOT_URL', async () => {
    const link = `${INSTANCE}/#/workspace?file-id=${FILE}`;

    expect(await credentialsOf({ PENPOT_URL: link }).credentials.env()).toEqual({ token: null, base: INSTANCE, file: link });
    expect(await credentialsOf({ PENPOT_URL: `${INSTANCE}/` }).credentials.env()).toEqual({ token: null, base: INSTANCE, file: null });
  });

  it('treats empty variables as missing', async () => {
    expect(await credentialsOf({ PENPOT_TOKEN: '  ', PENPOT_URL: '' }).credentials.env()).toEqual({ token: null, base: null, file: null });
  });

  it('prefers the typed token, then .env, then the saved key', async () => {
    const { credentials } = credentialsOf({ PENPOT_TOKEN: 'from-env' }, memoryKeys({ [INSTANCE]: 'saved' }));

    expect(await credentials.keyFor(INSTANCE, { instance: INSTANCE, key: 'typed' })).toEqual({ key: 'typed', from: KeySource.Typed });
    expect(await credentials.keyFor(INSTANCE)).toEqual({ key: 'from-env', from: KeySource.Env });
    expect(await credentialsOf({}, memoryKeys({ [INSTANCE]: 'saved' })).credentials.keyFor(INSTANCE)).toEqual({ key: 'saved', from: KeySource.Local });
    expect(await credentialsOf({}).credentials.keyFor(INSTANCE)).toBeNull();
  });

  it('uses a typed token only for the instance it was typed for', async () => {
    const { credentials } = credentialsOf({});

    expect(await credentials.keyFor('https://other.test', { instance: INSTANCE, key: 'typed' })).toBeNull();
  });

  it('saves only a typed token that worked, and drops only a saved one that was refused', async () => {
    const { credentials, keys } = credentialsOf({});

    credentials.settled(INSTANCE, { key: 'from-env', from: KeySource.Env }, Outcome.Read);
    credentials.settled(INSTANCE, { key: 'typed', from: KeySource.Typed }, Outcome.Refused);
    expect(keys.all).toEqual({});

    credentials.settled(INSTANCE, { key: 'typed', from: KeySource.Typed }, Outcome.Read);
    expect(keys.all).toEqual({ [INSTANCE]: 'typed' });

    credentials.settled(INSTANCE, { key: 'from-env', from: KeySource.Env }, Outcome.Refused);
    expect(keys.all).toEqual({ [INSTANCE]: 'typed' });

    credentials.settled(INSTANCE, { key: 'typed', from: KeySource.Local }, Outcome.Refused);
    expect(keys.all).toEqual({});
  });
});
