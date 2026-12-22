import { describe, expect, it } from 'vitest';
import { VERSIONS_INSTRUCTIONS } from './versions-instructions';

describe('what the agent is told when asked for versions', () => {
  it.each([
    ['says the estimate before starting', /about 2 dollars/],
    ['plans five directions that differ in structure', /five directions that differ in structure/],
    ['builds with the existing variant tools, one by one', /feega_variant_create then feega_variant_write/],
    ['makes each version look at its own page at both widths and fix its worst faults', /1440 and at 390[\s\S]*three worst faults/],
    ['forbids invented words and decoration without a purpose', /no invented words[\s\S]*no decoration without a purpose/],
    ['forbids a coloured border on one side', /no coloured border on one side/],
    ['reads the taste file and keeps a surprise', /\.feega\/taste\.md[\s\S]*surprise/],
    ['answers short, with no screenshots in the chat', /two lines[\s\S]*Never paste screenshots/]
  ])('%s', (_name, pattern) => {
    expect(VERSIONS_INSTRUCTIONS).toMatch(pattern);
  });
});
