import { describe, expect, it } from 'vitest';
import { WordKind, wordDiff } from './word-diff';

describe('wordDiff', () => {
  it('keeps unchanged words and marks an inserted one as added', () => {
    expect(wordDiff('Buy now', 'Buy it now')).toEqual([
      { kind: WordKind.Same, text: 'Buy' },
      { kind: WordKind.Added, text: 'it' },
      { kind: WordKind.Same, text: 'now' }
    ]);
  });

  it('marks a replaced word as removed then added', () => {
    expect(wordDiff('Hello world', 'Hello there')).toEqual([
      { kind: WordKind.Same, text: 'Hello' },
      { kind: WordKind.Removed, text: 'world' },
      { kind: WordKind.Added, text: 'there' }
    ]);
  });

  it('joins neighbouring words of the same kind into one part', () => {
    expect(wordDiff('Start free trial today', 'Start now')).toEqual([
      { kind: WordKind.Same, text: 'Start' },
      { kind: WordKind.Removed, text: 'free trial today' },
      { kind: WordKind.Added, text: 'now' }
    ]);
  });

  it('ignores runs of whitespace and line breaks', () => {
    expect(wordDiff('a  b\nc', 'a b c')).toEqual([{ kind: WordKind.Same, text: 'a b c' }]);
  });

  it('removes everything when the text is cleared and adds everything when it was empty', () => {
    expect(wordDiff('gone', '')).toEqual([{ kind: WordKind.Removed, text: 'gone' }]);
    expect(wordDiff('', 'new text')).toEqual([{ kind: WordKind.Added, text: 'new text' }]);
  });

  it('does not stall on very long texts', () => {
    const long = Array.from({ length: 3000 }, (_, i) => `w${i}`).join(' ');
    const parts = wordDiff(long, `${long} extra`);

    expect(parts.at(-1)).toEqual({ kind: WordKind.Added, text: 'extra' });
  });
});
