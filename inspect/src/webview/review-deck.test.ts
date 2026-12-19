import { describe, expect, it } from 'vitest';
import { FileKind, RunStatus, type RunView } from '../host/agent-runs/run-view';
import { deckOf, deferCard, orderCards } from './review-deck';

const run = (id: string): RunView => ({
  id,
  chat: 'c1',
  agent: 'OpenCode',
  branch: `feega/agent-${id}`,
  prompt: id,
  status: RunStatus.Review,
  summary: id,
  plan: [],
  files: [{ path: 'src/App.svelte', kind: FileKind.Modified, diff: null }],
  conflicts: [],
  note: null,
  pr: null
});

const cardsOf = (ids: string[]) => deckOf([], {}, ids.map(run));

describe('deferCard', () => {
  it('appends a newly deferred key to the end', () => {
    expect(deferCard(['run:a'], 'run:b')).toEqual(['run:a', 'run:b']);
  });

  it('moves an already deferred key to the very end', () => {
    expect(deferCard(['run:a', 'run:b', 'run:c'], 'run:a')).toEqual(['run:b', 'run:c', 'run:a']);
  });
});

describe('orderCards', () => {
  it('puts focused cards first when nothing is deferred', () => {
    const ordered = orderCards(cardsOf(['a', 'b', 'c']), [], 'b');

    expect(ordered.map((card) => card.key)).toEqual(['run:b', 'run:a', 'run:c']);
  });

  it('moves deferred cards after non-deferred cards in deferral order', () => {
    const cards = cardsOf(['a', 'b', 'c', 'd']);
    const deferred = deferCard(deferCard([], 'run:c'), 'run:a');
    const ordered = orderCards(cards, deferred, null);

    expect(ordered.map((card) => card.key)).toEqual(['run:b', 'run:d', 'run:c', 'run:a']);
  });

  it('rotates a deferred focused card to the back', () => {
    const ordered = orderCards(cardsOf(['a', 'b', 'c']), ['run:b'], 'b');

    expect(ordered.map((card) => card.key)).toEqual(['run:a', 'run:c', 'run:b']);
  });

  it('moves a re-deferred card to the very end again', () => {
    const cards = cardsOf(['a', 'b', 'c']);
    let deferred = deferCard([], 'run:a');
    deferred = deferCard(deferred, 'run:b');
    deferred = deferCard(deferred, 'run:a');

    expect(orderCards(cards, deferred, null).map((card) => card.key)).toEqual(['run:c', 'run:b', 'run:a']);
  });

  it('ignores deferred keys not present in cards', () => {
    const ordered = orderCards(cardsOf(['a', 'b']), ['run:gone', 'run:a'], null);

    expect(ordered.map((card) => card.key)).toEqual(['run:b', 'run:a']);
  });
});
