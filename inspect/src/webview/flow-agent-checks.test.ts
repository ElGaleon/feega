import { describe, expect, it } from 'vitest';
import { StepKind, type Step } from '../host/flow-record';
import { AgentCheckKind, agentFindingPrompt, evaluateAgentStep, type AgentStepFinding } from './flow-agent-checks';

const makeStep = (overrides: Partial<Step> = {}): Step => ({
  url: '/pricing',
  kind: StepKind.Click,
  label: "Click 'Start trial'",
  src: 'src/lib/Pricing.svelte:42:4',
  box: null,
  image: 'pricing/01.webp',
  ...overrides
});

describe('evaluateAgentStep', () => {
  it('returns no findings for a clean passing click step with feedback', () => {
    const findings = evaluateAgentStep({
      step: makeStep(),
      index: 0,
      result: { ok: true, url: '/checkout', title: 'Checkout', text: 'Complete signup' },
      previous: { url: '/pricing', title: 'Pricing', text: 'Choose a plan' },
      matchCount: 1
    });

    expect(findings).toEqual([]);
  });

  it('flags unlabelled-control when an interactive step has a generic or empty label', () => {
    const generic = evaluateAgentStep({
      step: makeStep({ label: 'Click element', name: undefined }),
      index: 1,
      result: { ok: true, url: '/next' },
      previous: { url: '/pricing' }
    });
    const empty = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Input, label: '', name: '   ' }),
      index: 2,
      result: { ok: true }
    });
    const namedSubmit = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Submit, label: 'Submit form', name: 'Contact form' }),
      index: 3,
      result: { ok: true, url: '/thanks' },
      previous: { url: '/contact' }
    });

    expect(generic.map((f) => f.kind)).toEqual([AgentCheckKind.UnlabelledControl]);
    expect(generic[0].stepIndex).toBe(1);
    expect(empty.map((f) => f.kind)).toEqual([AgentCheckKind.UnlabelledControl]);
    expect(namedSubmit).toEqual([]);
  });

  it('flags ambiguous-target for multiple matches or missing src without disambiguation', () => {
    const multi = evaluateAgentStep({
      step: makeStep(),
      index: 0,
      result: { ok: true },
      matchCount: 3
    });
    const noSrc = evaluateAgentStep({
      step: makeStep({ src: null, nth: undefined }),
      index: 1,
      result: { ok: true }
    });
    const withNth = evaluateAgentStep({
      step: makeStep({ src: null, nth: 0 }),
      index: 2,
      result: { ok: true }
    });

    expect(multi.map((f) => f.kind)).toEqual([AgentCheckKind.AmbiguousTarget]);
    expect(multi[0].detail).toContain('3');
    expect(noSrc.map((f) => f.kind)).toEqual([AgentCheckKind.AmbiguousTarget]);
    expect(withNth).toEqual([]);
  });

  it('flags silent-error when result.ok is false or result.error is present', () => {
    const failed = evaluateAgentStep({
      step: makeStep(),
      index: 0,
      result: { ok: false }
    });
    const withError = evaluateAgentStep({
      step: makeStep(),
      index: 1,
      result: { ok: true, error: 'Timeout waiting for button' }
    });

    expect(failed.map((f) => f.kind)).toEqual([AgentCheckKind.SilentError]);
    expect(withError.map((f) => f.kind)).toEqual([AgentCheckKind.SilentError]);
    expect(withError[0].detail).toBe('Timeout waiting for button');
  });

  it('flags no-feedback when click or submit causes no observable change', () => {
    const unchangedClick = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Click }),
      index: 2,
      result: { ok: true, url: '/pricing', title: 'Pricing', text: 'Same' },
      previous: { url: '/pricing', title: 'Pricing', text: 'Same' }
    });
    const unchangedSubmit = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Submit, label: "Submit 'Save'", name: 'Save' }),
      index: 3,
      result: { ok: true, url: '/settings', title: 'Settings', text: 'Form' },
      previous: { url: '/settings', title: 'Settings', text: 'Form' }
    });
    const changedText = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Click }),
      index: 4,
      result: { ok: true, url: '/pricing', title: 'Pricing', text: 'Saved!' },
      previous: { url: '/pricing', title: 'Pricing', text: 'Same' }
    });
    const unchangedInput = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Input, label: "Type in 'Email'", name: 'Email' }),
      index: 5,
      result: { ok: true, url: '/pricing', title: 'Pricing', text: 'Same' },
      previous: { url: '/pricing', title: 'Pricing', text: 'Same' }
    });
    const failedClick = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Click }),
      index: 6,
      result: { ok: false, url: '/pricing', title: 'Pricing', text: 'Same' },
      previous: { url: '/pricing', title: 'Pricing', text: 'Same' }
    });

    expect(unchangedClick.map((f) => f.kind)).toEqual([AgentCheckKind.NoFeedback]);
    expect(unchangedSubmit.map((f) => f.kind)).toEqual([AgentCheckKind.NoFeedback]);
    expect(changedText).toEqual([]);
    expect(unchangedInput).toEqual([]);
    expect(failedClick.map((f) => f.kind)).toEqual([AgentCheckKind.SilentError]);
  });

  it('skips control and ambiguity heuristics for non-interactive steps', () => {
    const findings = evaluateAgentStep({
      step: makeStep({ kind: StepKind.Navigate, label: '', src: null }),
      index: 0,
      result: { ok: true, url: '/home' },
      previous: { url: '/home' }
    });

    expect(findings).toEqual([]);
  });
});

describe('agentFindingPrompt', () => {
  it('builds a concise actionable prompt containing flow, step, kind, src, and detail', () => {
    const finding: AgentStepFinding = {
      kind: AgentCheckKind.UnlabelledControl,
      stepIndex: 1,
      label: 'Click element',
      src: 'src/lib/Header.svelte:18:2',
      detail: 'Interactive control has no accessible name.'
    };

    const prompt = agentFindingPrompt('Pricing signup', finding);

    expect(prompt).toContain('Pricing signup');
    expect(prompt).toContain('step 2');
    expect(prompt).toContain('unlabelled-control');
    expect(prompt).toContain('src/lib/Header.svelte:18:2');
    expect(prompt).toContain('aria-label');
  });

  it('handles findings without a source location', () => {
    const finding: AgentStepFinding = {
      kind: AgentCheckKind.AmbiguousTarget,
      stepIndex: 0,
      label: "Click 'Open'",
      src: null,
      detail: 'Matched 3 elements.'
    };

    const prompt = agentFindingPrompt('Onboarding', finding);

    expect(prompt).toContain('Onboarding');
    expect(prompt).toContain('ambiguous-target');
    expect(prompt).not.toContain('null');
  });
});
