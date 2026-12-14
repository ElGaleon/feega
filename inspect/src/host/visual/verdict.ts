import { DiffLineKind, VerdictKind, type Blast, type FileDiff, type Verdict } from '../../messages';
import { placesOf } from '../blast';

export const REVIEW_MARK = 'Feega change review.';

const NO_REASON = 'The agent flagged a problem without saying which.';
const OBJECT = /\{[^{}]*\}/g;
const LINE = /^\s*VERDICT:\s*(\w+)\s*(?:[-–—:]\s*(.*))?$/im;
const GOOD = new Set(['ok', 'good', 'pass', 'lgtm', 'fine', 'approve', 'approved', 'yes']);
const BAD = new Set(['issue', 'issues', 'problem', 'fail', 'warn', 'warning', 'bad', 'reject', 'no']);

const oneLine = (text: unknown): string => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '');

function verdictOf(word: unknown, reason: unknown, suggestion: unknown): Verdict {
  const said = oneLine(word).toLowerCase();
  if (GOOD.has(said)) {
    return { kind: VerdictKind.Good };
  }
  if (!BAD.has(said)) {
    return { kind: VerdictKind.Unclear };
  }
  const advice = oneLine(suggestion);

  return { kind: VerdictKind.Issue, reason: oneLine(reason) || NO_REASON, ...(advice ? { suggestion: advice } : {}) };
}

function fromObjects(reply: string): Verdict | null {
  for (const text of [...reply.matchAll(OBJECT)].map((m) => m[0]).reverse()) {
    try {
      const raw = JSON.parse(text) as Record<string, unknown>;
      if ('verdict' in raw) {
        return verdictOf(raw.verdict, raw.reason, raw.suggestion);
      }
    } catch {
      continue;
    }
  }

  return null;
}

function fromLine(reply: string): Verdict | null {
  const found = LINE.exec(reply);

  return found ? verdictOf(found[1], found[2], null) : null;
}

export const parseVerdict = (reply: string): Verdict => fromObjects(reply) ?? fromLine(reply) ?? { kind: VerdictKind.Unclear };

type ReviewInput = { prop: string; value: string; summary: string; diffs: FileDiff[]; blast?: Blast; images: number };

const MARKS: Record<DiffLineKind, string> = { [DiffLineKind.Context]: ' ', [DiffLineKind.Added]: '+', [DiffLineKind.Removed]: '-' };

const diffText = (diff: FileDiff): string => [`--- ${diff.path}`, ...diff.hunks.flatMap((hunk) => hunk.lines.map((line) => `${MARKS[line.kind]}${line.text}`))].join('\n');

const blastText = (blast?: Blast): string =>
  blast ? `Blast radius: ${blast.name} used in ${placesOf(blast.places)}: ${blast.sites.map((site) => `${site.file}:${site.line}`).join(', ')}` : 'Blast radius: used only here.';

const imagesText = (images: number): string => (images ? `Attached: ${images} screenshot${images === 1 ? '' : 's'} of the element, before and after the edit.` : 'No screenshots were captured for this edit.');

export const reviewPrompt = ({ prop, value, summary, diffs, blast, images }: ReviewInput): string =>
  [
    REVIEW_MARK,
    'Review one edit made in the Feega visual editor. Do not change any file.',
    `Edit: ${prop} → ${value}`,
    `Summary: ${summary}`,
    blastText(blast),
    imagesText(images),
    diffs.length ? `Diff:\n${diffs.map(diffText).join('\n\n')}` : 'Diff: not available.',
    'Check: does it break anything, is it the idiomatic way here (design token or class rather than an inline value), any side effects on the other places that share this code.',
    'Reply with one JSON object and nothing else: {"verdict":"ok"} when it is fine, or {"verdict":"issue","reason":"one short sentence","suggestion":"what to do instead, optional"}.'
  ].join('\n\n');

type SuggestionInput = { prop: string; value: string; at: string; reason: string; suggestion: string };

export const suggestionPrompt = ({ prop, value, at, reason, suggestion }: SuggestionInput): string =>
  [`A review of the edit ${prop} → ${value} at ${at} found a problem: ${reason}`, `Suggested fix: ${suggestion}`, 'Apply the suggestion to the code, keeping the look of the page the same unless the suggestion says otherwise.'].join('\n\n');
