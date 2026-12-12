import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { WhereField } from './editor-mode';
import { viewFacts } from './view-facts.svelte';

describe('view facts', () => {
  it('keeps the same facts when a value is set again, so an effect that sets it cannot loop', () => {
    viewFacts.set(WhereField.Persona, 'Mia');
    flushSync();
    const before = viewFacts.all;

    viewFacts.set(WhereField.Persona, 'Mia');
    viewFacts.set(WhereField.Frame, null);

    expect(viewFacts.all).toBe(before);
  });

  it('drops a field set to null', () => {
    viewFacts.set(WhereField.Persona, 'Mia');
    viewFacts.set(WhereField.Persona, null);

    expect(viewFacts.all[WhereField.Persona]).toBeUndefined();
  });
});
