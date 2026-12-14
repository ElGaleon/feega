import { describe, expect, it } from 'vitest';
import { DiffLineKind, VerdictKind } from '../../messages';
import { parseVerdict, REVIEW_MARK, reviewPrompt, suggestionPrompt } from './verdict';

describe('parseVerdict', () => {
  it('reads a good verdict', () => {
    expect(parseVerdict('{"verdict":"ok","reason":"Uses the token"}')).toEqual({ kind: VerdictKind.Good });
  });

  it('reads an issue with its reason and suggestion', () => {
    expect(parseVerdict('{"verdict":"issue","reason":"Inline style beats the class","suggestion":"Use .btn-lg instead"}')).toEqual({ kind: VerdictKind.Issue, reason: 'Inline style beats the class', suggestion: 'Use .btn-lg instead' });
  });

  it('finds the object inside a fenced block and surrounding chatter', () => {
    const reply = 'Sure, here is my review.\n\n```json\n{"verdict": "issue", "reason": "Breaks the footer"}\n```\nHope that helps.';

    expect(parseVerdict(reply)).toEqual({ kind: VerdictKind.Issue, reason: 'Breaks the footer' });
  });

  it('takes the last verdict when the agent wrote several', () => {
    expect(parseVerdict('{"verdict":"issue","reason":"first"} then {"verdict":"ok"}')).toEqual({ kind: VerdictKind.Good });
  });

  it('accepts a plain line form', () => {
    expect(parseVerdict('VERDICT: ok')).toEqual({ kind: VerdictKind.Good });
    expect(parseVerdict('VERDICT: issue - It changes every card')).toEqual({ kind: VerdictKind.Issue, reason: 'It changes every card' });
  });

  it('is case and wording tolerant', () => {
    expect(parseVerdict('{"verdict":"LGTM"}')).toEqual({ kind: VerdictKind.Good });
    expect(parseVerdict('{"verdict":"Problem","reason":"x"}')).toEqual({ kind: VerdictKind.Issue, reason: 'x' });
  });

  it('keeps the reason to one line', () => {
    const verdict = parseVerdict('{"verdict":"issue","reason":"first line\\nsecond line"}');

    expect(verdict).toEqual({ kind: VerdictKind.Issue, reason: 'first line second line' });
  });

  it('gives a reason to an issue that came without one', () => {
    expect(parseVerdict('{"verdict":"issue"}')).toEqual({ kind: VerdictKind.Issue, reason: 'The agent flagged a problem without saying which.' });
  });

  it('drops an empty suggestion', () => {
    expect(parseVerdict('{"verdict":"issue","reason":"r","suggestion":"  "}')).toEqual({ kind: VerdictKind.Issue, reason: 'r' });
  });

  it.each(['', 'Looks fine to me, I guess', '{"verdict":', '{"verdict":42}', '{"other":true}', 'null'])('calls %j unclear', (reply) => {
    expect(parseVerdict(reply)).toEqual({ kind: VerdictKind.Unclear });
  });
});

describe('reviewPrompt', () => {
  const diffs = [{ path: 'src/Hero.svelte', added: 1, removed: 1, hunks: [{ lines: [{ kind: DiffLineKind.Removed, old: 4, now: null, text: 'padding: 12px;' }, { kind: DiffLineKind.Added, old: null, now: 4, text: 'padding: 32px;' }] }] }];

  it('carries the summary, the diff, the blast radius and the answer format', () => {
    const prompt = reviewPrompt({ prop: 'padding', value: '32px', summary: 'padding 12px → 32px', diffs, blast: { name: '.card', places: 3, sites: [{ file: 'src/A.svelte', line: 2 }] }, images: 2 });

    expect(prompt.startsWith(REVIEW_MARK)).toBe(true);
    expect(prompt).toContain('padding 12px → 32px');
    expect(prompt).toContain('-padding: 12px;');
    expect(prompt).toContain('+padding: 32px;');
    expect(prompt).toContain('.card used in 3 places');
    expect(prompt).toContain('src/A.svelte:2');
    expect(prompt).toContain('before and after');
    expect(prompt).toContain('"verdict"');
  });

  it('says there are no pictures when none were captured and no blast when local', () => {
    const prompt = reviewPrompt({ prop: 'color', value: 'red', summary: 'color → red', diffs: [], images: 0 });

    expect(prompt).toContain('No screenshots');
    expect(prompt).toContain('only here');
  });
});

describe('suggestionPrompt', () => {
  it('asks the agent to apply the suggestion to that edit and states why', () => {
    const prompt = suggestionPrompt({ prop: 'padding', value: '32px', at: 'src/Hero.svelte:4:2', reason: 'Inline value beats the token', suggestion: 'Use var(--space-8)' });

    expect(prompt).toContain('padding → 32px');
    expect(prompt).toContain('src/Hero.svelte:4:2');
    expect(prompt).toContain('Inline value beats the token');
    expect(prompt).toContain('Use var(--space-8)');
  });
});
