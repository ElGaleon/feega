export enum Device {
  Desktop = 'desktop',
  Phone = 'phone',
  Tablet = 'tablet'
}

export type Level = 1 | 2 | 3 | 4 | 5;

export type BuyerPersona = {
  slug: string;
  name: string;
  role: string;
  companyType: string;
  goals: string;
  frustrations: string;
  techSavvy: Level;
  device: Device;
  patience: Level;
  priceSensitivity: Level;
  wouldPay: string;
  notes: string;
  seed?: string;
};

export type UnreadablePersona = { file: string; reason: string };

export const LEVELS: Level[] = [1, 2, 3, 4, 5];
export const PERSONAS_DIR = '.feega/personas';

const FRONT = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
const MIDDLE_LEVEL: Level = 3;
const FALLBACK_SLUG = 'persona';

const TEXT_KEYS = { role: 'role', companyType: 'company_type', goals: 'goals', frustrations: 'frustrations', wouldPay: 'would_pay' } as const;
const LEVEL_KEYS = { techSavvy: 'tech_savvy', patience: 'patience', priceSensitivity: 'price_sensitivity' } as const;

const KEY_ALIASES: Record<string, string> = {
  full_name: 'name',
  persona: 'name',
  title: 'role',
  job_title: 'role',
  job: 'role',
  company: 'company_type',
  company_size: 'company_type',
  organization: 'company_type',
  goal: 'goals',
  needs: 'goals',
  jobs_to_be_done: 'goals',
  frustration: 'frustrations',
  pain_points: 'frustrations',
  pains: 'frustrations',
  pay: 'would_pay',
  willingness_to_pay: 'would_pay',
  budget: 'would_pay',
  tech: 'tech_savvy',
  tech_level: 'tech_savvy',
  price: 'price_sensitivity'
};

const DEVICE_ALIASES: Record<string, Device> = { mobile: Device.Phone, smartphone: Device.Phone, laptop: Device.Desktop, computer: Device.Desktop, ipad: Device.Tablet };

const HEADING = /^#\s+(.+)$/m;

export const avatarSeedOf = (persona: Pick<BuyerPersona, 'slug' | 'seed'>): string => persona.seed || persona.slug;

export const slugOf = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || FALLBACK_SLUG;

const levelOf = (raw: string | undefined): Level => {
  const value = Math.round(parseFloat(raw ?? ''));

  return (Number.isFinite(value) ? Math.min(Math.max(value, 1), 5) : MIDDLE_LEVEL) as Level;
};

const deviceOf = (raw: string | undefined): Device => {
  const word = (raw ?? '').trim().toLowerCase();

  return Object.values(Device).find((one) => one === word) ?? DEVICE_ALIASES[word] ?? Device.Desktop;
};

const keyOf = (raw: string): string => {
  const key = raw
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  return KEY_ALIASES[key] ?? key;
};

const nameOfSlug = (slug: string): string =>
  slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

function valueOf(raw: string): string {
  if (!raw.startsWith('"')) {
    return raw;
  }
  try {
    return JSON.parse(raw) as string;
  } catch {
    return raw;
  }
}

function fieldsOf(block: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of block.split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) {
      fields[keyOf(line.slice(0, at))] = valueOf(line.slice(at + 1).trim());
    }
  }

  return fields;
}

export function parsePersona(slug: string, text: string): BuyerPersona | null {
  const clean = text.replace(/\r\n/g, '\n');
  if (clean.trim() === '') {
    return null;
  }
  const match = FRONT.exec(clean);
  const fields = match ? fieldsOf(match[1]) : {};
  const body = match ? match[2] : clean;
  const heading = HEADING.exec(body);
  const notes = (fields.name || !heading ? body : body.replace(heading[0], '')).trim();
  const text_ = (key: string) => fields[key] ?? '';

  return {
    slug,
    name: fields.name || heading?.[1].trim() || nameOfSlug(slug) || slug,
    role: text_(TEXT_KEYS.role),
    companyType: text_(TEXT_KEYS.companyType),
    goals: text_(TEXT_KEYS.goals),
    frustrations: text_(TEXT_KEYS.frustrations),
    techSavvy: levelOf(fields[LEVEL_KEYS.techSavvy]),
    device: deviceOf(fields.device),
    patience: levelOf(fields[LEVEL_KEYS.patience]),
    priceSensitivity: levelOf(fields[LEVEL_KEYS.priceSensitivity]),
    wouldPay: text_(TEXT_KEYS.wouldPay),
    notes,
    ...(fields.seed ? { seed: fields.seed } : {})
  };
}

export function serializePersona(persona: BuyerPersona): string {
  const lines = [
    `name: ${JSON.stringify(persona.name)}`,
    ...Object.entries(TEXT_KEYS).map(([field, key]) => `${key}: ${JSON.stringify(persona[field as keyof typeof TEXT_KEYS])}`),
    `device: ${persona.device}`,
    ...Object.entries(LEVEL_KEYS).map(([field, key]) => `${key}: ${persona[field as keyof typeof LEVEL_KEYS]}`),
    ...(persona.seed ? [`seed: ${JSON.stringify(persona.seed)}`] : [])
  ];

  return `---\n${lines.join('\n')}\n---\n${persona.notes.trim()}\n`;
}

const BLANK_NAME = 'New persona';

function freeName(base: string, taken: BuyerPersona[], first: string): string {
  const names = new Set(taken.map((one) => one.name));
  for (let n = 1; ; n++) {
    const name = n === 1 ? first : `${base} ${n}`;
    if (!names.has(name)) {
      return name;
    }
  }
}

export const blankPersona = (taken: BuyerPersona[]): BuyerPersona => ({ slug: '', name: freeName(BLANK_NAME, taken, BLANK_NAME), role: '', companyType: '', goals: '', frustrations: '', techSavvy: MIDDLE_LEVEL, device: Device.Desktop, patience: MIDDLE_LEVEL, priceSensitivity: MIDDLE_LEVEL, wouldPay: '', notes: '' });

export const duplicateOf = (persona: BuyerPersona, taken: BuyerPersona[]): BuyerPersona => ({ ...persona, slug: '', seed: undefined, name: freeName(`${persona.name} copy`, taken, `${persona.name} copy`) });

const SEED_LENGTH = 6;
const SEED_RADIX = 36;

export const randomSeed = (): string => Math.random().toString(SEED_RADIX).slice(2, 2 + SEED_LENGTH);
