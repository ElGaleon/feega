import { ANNUAL_SAVING_PERCENT, CloudInterval } from './prices';

export const PRO_TRIAL_DAYS = 7;

export const INCLUDED_COMPUTE_PER_EDITOR = 5;

export const AI_CREDIT_TIERS = [
  { name: 'Starter', perMonth: 20 },
  { name: 'Creator', perMonth: 50 },
  { name: 'Power', perMonth: 100 },
  { name: 'Ultra', perMonth: 200 }
] as const;

export type ComputeTier = {
  name: string;
  extraPerMonth: number | null;
  machineHours: number | null;
  hoursPerEditor: boolean;
  hours: string;
  machines: string;
  size: string;
};

export const COMPUTE_TIERS: readonly ComputeTier[] = [
  { name: 'Included', extraPerMonth: 0, machineHours: 20, hoursPerEditor: true, hours: 'About 20 h per editor', machines: '1 at once', size: '2 vCPU / 4 GB' },
  { name: 'Standard', extraPerMonth: 25, machineHours: 100, hoursPerEditor: false, hours: 'About 100 h', machines: '2 at once', size: '4 GB' },
  { name: 'Advanced', extraPerMonth: 50, machineHours: 200, hoursPerEditor: false, hours: 'About 200 h', machines: '4 at once', size: 'Up to 8 GB' },
  { name: 'Scale', extraPerMonth: 250, machineHours: null, hoursPerEditor: false, hours: 'Intensive agency use', machines: 'Many at once', size: 'Up to 16 GB' },
  { name: 'Enterprise', extraPerMonth: null, machineHours: null, hoursPerEditor: false, hours: 'Custom', machines: 'Custom', size: 'Custom' }
];

export const AI_CREDIT_MARKUP_PERCENT = 12;

export type EditorBand = { firstEditor: number; lastEditor: number; perMonth: number };

export const EDITOR_BANDS: readonly EditorBand[] = [
  { firstEditor: 1, lastEditor: 3, perMonth: 15 },
  { firstEditor: 4, lastEditor: 10, perMonth: 13 },
  { firstEditor: 11, lastEditor: 25, perMonth: 11 },
  { firstEditor: 26, lastEditor: Infinity, perMonth: 9 }
];

const PERCENT = 100;

const editorsInBand = (band: EditorBand, editors: number): number => Math.max(0, Math.min(editors, band.lastEditor) - band.firstEditor + 1);

export const editorsMonthly = (editors: number): number =>
  EDITOR_BANDS.reduce((total, band) => total + editorsInBand(band, editors) * band.perMonth, 0);

export const editorsPerMonth = (editors: number, interval: CloudInterval): number => {
  const monthly = editorsMonthly(editors);

  return interval === CloudInterval.Annual ? Math.round((monthly * (PERCENT - ANNUAL_SAVING_PERCENT)) / PERCENT) : monthly;
};

export const AGENCY_EXAMPLE_EDITORS = 5;

export const agencyExampleTotal = (): number => editorsMonthly(AGENCY_EXAMPLE_EDITORS);

export const MAX_EDITORS = 50;

export const clampEditors = (value: number): number => (Number.isFinite(value) ? Math.min(MAX_EDITORS, Math.max(1, Math.floor(value))) : 1);

export const SIMULATOR_COMPUTE_TIERS = COMPUTE_TIERS.filter((tier) => tier.extraPerMonth !== null);

export const NO_CREDITS = 'None';

export type SimulatorInput = {
  editors: number;
  computeTier: string;
  creditTier: string;
  interval: CloudInterval;
};

export type BandLine = { firstEditor: number; lastEditor: number; count: number; perMonth: number; subtotal: number };

export type Quote = {
  bands: BandLine[];
  editors: number;
  compute: number;
  credits: number;
  total: number;
  fullPrice: number;
  saving: number;
  perEditor: number;
  machineHours: number | null;
  creditValue: number;
};

const discounted = (amount: number, interval: CloudInterval): number =>
  interval === CloudInterval.Annual ? Math.round((amount * (PERCENT - ANNUAL_SAVING_PERCENT)) / PERCENT) : amount;

export const bandLines = (editors: number): BandLine[] =>
  EDITOR_BANDS.map((band) => ({ ...band, count: editorsInBand(band, editors), subtotal: editorsInBand(band, editors) * band.perMonth })).filter((line) => line.count > 0);

export const machineHours = (tier: ComputeTier, editors: number): number | null => {
  if (tier.machineHours === null) {
    return null;
  }

  return tier.hoursPerEditor ? tier.machineHours * editors : tier.machineHours;
};

export const creditValueOf = (perMonth: number): number => Math.round(perMonth / (1 + AI_CREDIT_MARKUP_PERCENT / PERCENT));

export const quoteOf = (input: SimulatorInput): Quote => {
  const editors = clampEditors(input.editors);
  const tier = SIMULATOR_COMPUTE_TIERS.find((item) => item.name === input.computeTier) ?? SIMULATOR_COMPUTE_TIERS[0];
  const creditTier = AI_CREDIT_TIERS.find((item) => item.name === input.creditTier);

  const editorsPart = discounted(editorsMonthly(editors), input.interval);
  const compute = discounted(tier.extraPerMonth ?? 0, input.interval);
  const credits = creditTier?.perMonth ?? 0;
  const total = editorsPart + compute + credits;
  const fullPrice = editors * EDITOR_BANDS[0].perMonth + (tier.extraPerMonth ?? 0) + credits;

  return {
    bands: bandLines(editors),
    editors: editorsPart,
    compute,
    credits,
    total,
    fullPrice,
    saving: fullPrice - total,
    perEditor: editorsPart / editors,
    machineHours: machineHours(tier, editors),
    creditValue: creditTier ? creditValueOf(creditTier.perMonth) : 0
  };
};

export type Preset = { name: string; editors: number; computeTier: string };

export const SIMULATOR_PRESETS: readonly Preset[] = [
  { name: 'Freelancer', editors: 1, computeTier: 'Included' },
  { name: 'Duo', editors: 2, computeTier: 'Included' },
  { name: 'Agency', editors: 5, computeTier: 'Standard' },
  { name: 'Team', editors: 12, computeTier: 'Advanced' }
];
