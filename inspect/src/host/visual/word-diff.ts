export enum WordKind {
  Same = 'same',
  Removed = 'removed',
  Added = 'added'
}

export type WordPart = { kind: WordKind; text: string };

const MAX_CELLS = 1_000_000;
const WORDS = /\S+/g;

const wordsOf = (text: string): string[] => text.match(WORDS) ?? [];

const joined = (parts: WordPart[]): WordPart[] =>
  parts.reduce<WordPart[]>((out, part) => {
    const last = out.at(-1);
    if (last?.kind === part.kind) {
      last.text = `${last.text} ${part.text}`;
      return out;
    }
    out.push({ ...part });

    return out;
  }, []);

const partsOf = (kind: WordKind, words: string[]): WordPart[] => words.map((text) => ({ kind, text }));

function middleOf(was: string[], now: string[]): WordPart[] {
  if (was.length * now.length > MAX_CELLS) {
    return [...partsOf(WordKind.Removed, was), ...partsOf(WordKind.Added, now)];
  }
  const width = now.length + 1;
  const table = new Uint32Array((was.length + 1) * width);
  for (let i = was.length - 1; i >= 0; i--) {
    for (let j = now.length - 1; j >= 0; j--) {
      table[i * width + j] = was[i] === now[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }

  const parts: WordPart[] = [];
  let i = 0;
  let j = 0;
  while (i < was.length && j < now.length) {
    if (was[i] === now[j]) {
      parts.push({ kind: WordKind.Same, text: was[i] });
      i++;
      j++;
      continue;
    }
    if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      parts.push({ kind: WordKind.Removed, text: was[i++] });
      continue;
    }
    parts.push({ kind: WordKind.Added, text: now[j++] });
  }

  return [...parts, ...partsOf(WordKind.Removed, was.slice(i)), ...partsOf(WordKind.Added, now.slice(j))];
}

export function wordDiff(before: string, after: string): WordPart[] {
  const was = wordsOf(before);
  const now = wordsOf(after);
  let head = 0;
  while (head < was.length && head < now.length && was[head] === now[head]) {
    head++;
  }
  let tail = 0;
  while (tail < was.length - head && tail < now.length - head && was[was.length - 1 - tail] === now[now.length - 1 - tail]) {
    tail++;
  }

  return joined([...partsOf(WordKind.Same, was.slice(0, head)), ...middleOf(was.slice(head, was.length - tail), now.slice(head, now.length - tail)), ...partsOf(WordKind.Same, was.slice(was.length - tail))]);
}
