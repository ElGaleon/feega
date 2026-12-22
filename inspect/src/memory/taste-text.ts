import { withinBudget } from './memory-text';

export const TASTE_FILE = '.feega/taste.md';

export const TASTE_BUDGET = 1500;

export enum Verdict {
  Chosen = 'chosen',
  Left = 'left',
  AskedAgain = 'asked again'
}

export type TasteEntry = { date: string; page: string; idea: string; verdict: Verdict; edited: string[] };

const NO_EDITS = 'no hand edits';
const SURPRISE_RULE = 'Lean towards the ideas marked chosen, stay away from the ones marked left, and make one of every five versions a surprise that breaks these habits on purpose.';
const READ_RULE = 'What this person picked and left in earlier versions, kept in the project:';

const editsText = (edited: string[]): string => (edited.length ? `changed by hand: ${edited.join(', ')}` : NO_EDITS);

export const tasteLine = ({ date, page, idea, verdict, edited }: TasteEntry): string => `- ${date} · ${page} · ${idea} · ${verdict}${verdict === Verdict.Chosen ? ` · ${editsText(edited)}` : ''}`;

export function tasteBlock(text: string): string | null {
  return text.trim() ? [READ_RULE, withinBudget(text, TASTE_BUDGET, TASTE_FILE), SURPRISE_RULE].join('\n') : null;
}
