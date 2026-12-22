import type { AccessKeys } from './access-keys';
import { penpotInstanceOf, penpotLinkOf } from './client';

export enum KeySource {
  Typed = 'typed',
  Env = 'env',
  Local = 'local'
}

export enum Outcome {
  Read = 'read',
  Refused = 'refused'
}

enum Keep {
  Save = 'save',
  Drop = 'drop',
  Leave = 'leave'
}

const KEEP_AFTER: Record<KeySource, Record<Outcome, Keep>> = {
  [KeySource.Typed]: { [Outcome.Read]: Keep.Save, [Outcome.Refused]: Keep.Leave },
  [KeySource.Env]: { [Outcome.Read]: Keep.Leave, [Outcome.Refused]: Keep.Leave },
  [KeySource.Local]: { [Outcome.Read]: Keep.Leave, [Outcome.Refused]: Keep.Drop }
};

export const TOKEN_VAR = 'PENPOT_TOKEN';
export const URL_VAR = 'PENPOT_URL';

export type TypedKey = { instance: string; key: string };
export type ChosenKey = { key: string; from: KeySource };
export type PenpotEnv = { token: string | null; base: string | null; file: string | null };
export type CredentialsDeps = { vars: () => Promise<Record<string, string>>; keys: AccessKeys };
export type PenpotCredentials = ReturnType<typeof penpotCredentials>;

export function penpotCredentials({ vars, keys }: CredentialsDeps) {
  async function env(): Promise<PenpotEnv> {
    const read = await vars();
    const token = read[TOKEN_VAR]?.trim() || null;
    const url = read[URL_VAR]?.trim() ?? '';

    return { token, base: penpotInstanceOf(url), file: penpotLinkOf(url) ? url : null };
  }

  async function keyFor(base: string, typed?: TypedKey | null): Promise<ChosenKey | null> {
    if (typed?.instance === base) {
      return { key: typed.key, from: KeySource.Typed };
    }

    const { token } = await env();
    if (token) {
      return { key: token, from: KeySource.Env };
    }

    const saved = keys.get(base);

    return saved ? { key: saved, from: KeySource.Local } : null;
  }

  function settled(base: string, { key, from }: ChosenKey, outcome: Outcome): void {
    const keep = KEEP_AFTER[from][outcome];
    if (keep === Keep.Save) {
      keys.set(base, key);
    }
    if (keep === Keep.Drop) {
      keys.drop(base);
    }
  }

  return { env, keyFor, settled };
}
