import { createHash } from 'node:crypto';
import { DATA_AGENT } from '../data/data-agent';
import { ProposalState } from '../proposals/proposal';
import { work, type Brief, type WakePorts } from '../wake/wake';
import { TriggerKind, type Routine, type RoutineEvent } from './routine';
import { Outcome, usedToday, type Run } from './store';

export const ROUTINE_SIGNAL = 'routine';

const DIGEST_CHARS = 12;
const HOME = '/';
const PAYLOAD_MAX_CHARS = 4000;

export type RunPorts = {
  wake: WakePorts;
  now: () => number;
  runs: { load: (id: string) => Promise<Run[]>; append: (id: string, run: Run) => Promise<void> };
};

type Input = { context: string; untrusted?: string };

const payloadText = (payload: unknown): string => JSON.stringify(payload, null, 1)?.slice(0, PAYLOAD_MAX_CHARS) ?? '';

const INPUTS: Record<TriggerKind, (event: RoutineEvent) => Input> = {
  [TriggerKind.Cron]: () => ({ context: 'its schedule came due' }),
  [TriggerKind.Manual]: () => ({ context: 'it was run by hand' }),
  [TriggerKind.Signal]: (event) => {
    const { signal } = event as Extract<RoutineEvent, { kind: TriggerKind.Signal }>;

    return { context: `signal ${signal.kind} on page ${signal.route} (${signal.fingerprint})` };
  },
  [TriggerKind.Webhook]: (event) => ({ context: 'an inbound webhook arrived', untrusted: payloadText((event as Extract<RoutineEvent, { kind: TriggerKind.Webhook }>).payload) }),
  [TriggerKind.Github]: (event) => {
    const github = event as Extract<RoutineEvent, { kind: TriggerKind.Github }>;

    return { context: `GitHub event ${github.event}${github.action ? `.${github.action}` : ''}`, untrusted: payloadText(github.payload) };
  }
};

const digestOf = (event: RoutineEvent): string => {
  const { at: _at, ...stable } = event;

  return createHash('sha256').update(JSON.stringify(stable)).digest('hex').slice(0, DIGEST_CHARS);
};

const noteOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export async function runRoutine(ports: RunPorts, routine: Routine, event: RoutineEvent): Promise<Run | null> {
  const now = ports.now();
  const digest = digestOf(event);
  const finish = async (outcome: Outcome, rest: Partial<Run> = {}): Promise<Run> => {
    const run: Run = { at: new Date(ports.now()).toISOString(), trigger: event.kind, digest, agent: routine.agent, outcome, proposals: [], ...rest };
    await ports.runs.append(routine.id, run);

    return run;
  };

  const used = usedToday(await ports.runs.load(routine.id), now);
  if (used.runs >= routine.limits.runsPerDay) {
    return finish(Outcome.OverRuns);
  }
  if (used.tokens >= routine.limits.tokensPerDay) {
    return finish(Outcome.OverTokens);
  }
  if (!(await ports.wake.lock.take())) {
    return null;
  }

  try {
    const capped = await ports.wake.spend?.admit(routine.agent, routine.id);
    if (capped) {
      return await finish(Outcome.OverRuns, { note: capped });
    }

    return await started(ports, routine, event, { digest, tokenCap: routine.limits.tokensPerDay - used.tokens }, finish);
  } finally {
    await ports.wake.lock.free();
  }
}

type Finish = (outcome: Outcome, rest?: Partial<Run>) => Promise<Run>;

async function started(ports: RunPorts, routine: Routine, event: RoutineEvent, { digest, tokenCap }: { digest: string; tokenCap: number }, finish: Finish): Promise<Run> {
  if (routine.agent === DATA_AGENT) {
    const found = (await ports.wake.data?.()) ?? [];

    return finish(found.length ? Outcome.Proposed : Outcome.Nothing, { proposals: found.map((proposal) => proposal.id) });
  }

  let tokens: number | undefined;
  const input = INPUTS[event.kind](event);
  const brief: Brief = { task: routine.prompt, context: input.context, scope: routine.scope, ...(input.untrusted !== undefined && { untrusted: input.untrusted }) };
  const request = { agent: routine.agent, signal: { kind: ROUTINE_SIGNAL, route: routine.scope[0] ?? HOME, fingerprint: `${routine.id}:${digest}` } };

  try {
    const proposal = await work(ports.wake, request, tokenCap, { brief, routine: routine.id, onUsage: (used) => (tokens = used) });
    const usage = tokens === undefined ? {} : { tokens };
    if (proposal?.state === ProposalState.Failed) {
      return finish(Outcome.Failed, { ...usage, note: proposal.line, proposals: [proposal.id] });
    }

    return finish(proposal ? Outcome.Proposed : Outcome.Nothing, { ...usage, proposals: proposal ? [proposal.id] : [] });
  } catch (error) {
    return finish(Outcome.Failed, { note: noteOf(error) });
  }
}
