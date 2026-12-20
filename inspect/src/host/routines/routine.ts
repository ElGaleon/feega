import { SignalKind, type Signal } from '../signals/signal';
import { parseCron } from './cron';

export enum TriggerKind {
  Cron = 'cron',
  Signal = 'signal',
  Webhook = 'webhook',
  Github = 'github',
  Manual = 'manual'
}

export type Trigger =
  | { kind: TriggerKind.Cron; schedule: string }
  | { kind: TriggerKind.Signal; signal: SignalKind }
  | { kind: TriggerKind.Webhook }
  | { kind: TriggerKind.Github; event: string }
  | { kind: TriggerKind.Manual };

export type RoutineEvent =
  | { kind: TriggerKind.Cron; routineId: string; at: number }
  | { kind: TriggerKind.Signal; signal: Signal; at: number }
  | { kind: TriggerKind.Webhook; routineId: string; payload: unknown; at: number }
  | { kind: TriggerKind.Github; routineId: string; event: string; action?: string; payload: unknown; at: number }
  | { kind: TriggerKind.Manual; routineId: string; at: number };

export type Limits = { runsPerDay: number; tokensPerDay: number };

export type Routine = { id: string; name: string; enabled: boolean; trigger: Trigger; agent: string; prompt: string; scope: string[]; limits: Limits };

export const DEFAULT_LIMITS: Limits = { runsPerDay: 3, tokensPerDay: 400_000 };

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const HOME = '/';
const SIGNAL_KINDS = new Set<string>(Object.values(SignalKind));

type Raw = Record<string, unknown>;

type Row = {
  fed: boolean;
  label: (trigger: Trigger) => string;
  parse: (raw: Raw) => Trigger | null;
  fires: (trigger: Trigger, routineId: string, event: RoutineEvent) => boolean;
};

const forRoutine = (_trigger: Trigger, routineId: string, event: RoutineEvent): boolean => 'routineId' in event && event.routineId === routineId;

export const TRIGGERS: Record<TriggerKind, Row> = {
  [TriggerKind.Cron]: {
    fed: false,
    label: (trigger) => `Schedule ${(trigger as Extract<Trigger, { kind: TriggerKind.Cron }>).schedule}`,
    parse: (raw) => (typeof raw.schedule === 'string' && parseCron(raw.schedule) ? { kind: TriggerKind.Cron, schedule: raw.schedule } : null),
    fires: forRoutine
  },
  [TriggerKind.Signal]: {
    fed: false,
    label: (trigger) => `Signal ${(trigger as Extract<Trigger, { kind: TriggerKind.Signal }>).signal}`,
    parse: (raw) => (typeof raw.signal === 'string' && SIGNAL_KINDS.has(raw.signal) ? { kind: TriggerKind.Signal, signal: raw.signal as SignalKind } : null),
    fires: (trigger, _id, event) => trigger.kind === TriggerKind.Signal && event.kind === TriggerKind.Signal && event.signal.kind === trigger.signal
  },
  [TriggerKind.Webhook]: {
    fed: true,
    label: () => 'Webhook',
    parse: () => ({ kind: TriggerKind.Webhook }),
    fires: forRoutine
  },
  [TriggerKind.Github]: {
    fed: true,
    label: (trigger) => `GitHub ${(trigger as Extract<Trigger, { kind: TriggerKind.Github }>).event}`,
    parse: (raw) => (typeof raw.event === 'string' && raw.event !== '' ? { kind: TriggerKind.Github, event: raw.event } : null),
    fires: (trigger, id, event) => trigger.kind === TriggerKind.Github && event.kind === TriggerKind.Github && forRoutine(trigger, id, event) && [event.event, `${event.event}.${event.action}`].includes(trigger.event)
  },
  [TriggerKind.Manual]: {
    fed: false,
    label: () => 'Manual',
    parse: () => ({ kind: TriggerKind.Manual }),
    fires: forRoutine
  }
};

export const firing = (routines: Routine[], event: RoutineEvent): Routine[] =>
  routines.filter((routine) => routine.trigger.kind === event.kind && (routine.enabled || event.kind === TriggerKind.Manual) && TRIGGERS[event.kind].fires(routine.trigger, routine.id, event));

const count = (value: unknown, fallback: number): number => (Number.isInteger(value) && (value as number) >= 0 ? (value as number) : fallback);

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

export function parseRoutine(id: string, text: string): Routine | null {
  try {
    const raw = JSON.parse(text) as Raw | null;
    const trigger = raw?.trigger as Raw | undefined;
    const row = trigger && TRIGGERS[trigger.kind as TriggerKind];
    const parsed = row?.parse(trigger);
    const scope = raw?.scope === undefined ? [HOME] : raw.scope;
    const limits = (raw?.limits ?? {}) as Raw;
    const scoped = Array.isArray(scope) && scope.length > 0 && scope.every((route) => typeof route === 'string' && route.startsWith(HOME));
    if (!raw || (raw.id !== undefined && raw.id !== id) || !ID.test(id) || !parsed || !isText(raw.agent) || !isText(raw.name) || typeof raw.prompt !== 'string' || !scoped) {
      return null;
    }

    return {
      id,
      name: raw.name,
      enabled: raw.enabled === true,
      trigger: parsed,
      agent: raw.agent,
      prompt: raw.prompt,
      scope: scope as string[],
      limits: { runsPerDay: count(limits.runsPerDay, DEFAULT_LIMITS.runsPerDay), tokensPerDay: count(limits.tokensPerDay, DEFAULT_LIMITS.tokensPerDay) }
    };
  } catch {
    return null;
  }
}

export const serializeRoutine = (routine: Routine): string => `${JSON.stringify(routine, null, 2)}\n`;
