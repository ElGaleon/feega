type Word = { key: string; end: number };

const PUNCTUATION = /^[.,;:!?…。、！？]/;

const WORDS = new Intl.Segmenter(undefined, { granularity: 'word' });

function wordsOf(text: string): Word[] {
  return [...WORDS.segment(text)].filter((part) => part.isWordLike).map((part) => ({ key: part.segment.toLowerCase(), end: part.index + part.segment.length }));
}

function joined(before: string, after: string): string {
  if (!before || !after || /\s$/.test(before) || /^\s/.test(after)) {
    return before + after;
  }

  return `${before} ${after}`;
}

const agreement = (before: Word[], after: Word[]) => {
  let count = 0;
  while (count < before.length && count < after.length && before[count].key === after[count].key) {
    count += 1;
  }

  return count;
};

export function stabiliserOf() {
  let history = '';
  let previous: Word[] = [];
  let lockedWords = 0;
  let lockedText = '';
  let tentative = '';

  const windowText = () => lockedText + tentative;

  return {
    push(text: string): string {
      const words = wordsOf(text);
      const agreed = Math.max(lockedWords, agreement(previous, words));
      previous = words;
      if (agreed > lockedWords && words.length >= agreed) {
        const from = lockedWords > 0 ? words[lockedWords - 1].end : 0;
        lockedText += text.slice(from, words[agreed - 1].end);
        lockedWords = agreed;
      }
      if (lockedWords === 0) {
        tentative = text;
      } else {
        tentative = words.length >= lockedWords ? text.slice(words[lockedWords - 1].end) : '';
      }

      return joined(history, windowText());
    },

    commit(count: number): string {
      const text = windowText();
      const words = wordsOf(text);
      const taken = Math.min(count, words.length);
      let end = taken > 0 ? words[taken - 1].end : 0;
      while (end > 0 && PUNCTUATION.test(text.slice(end))) {
        end += 1;
      }
      history = joined(history, text.slice(0, end));
      const rest = text.slice(end);
      previous = [];
      lockedWords = 0;
      lockedText = '';
      tentative = '';

      return joined(history, rest);
    }
  };
}
