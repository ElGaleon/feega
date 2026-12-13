import { describe, expect, it } from 'vitest';
import { withDictated } from './dictation-text';

describe('dictated words land after what was typed', () => {
  it('into an empty input as they are', () => {
    expect(withDictated('', 'ciao')).toBe('ciao');
  });

  it('after typed text with one space between', () => {
    expect(withDictated('make it', 'bigger')).toBe('make it bigger');
  });

  it('without doubling a space already there', () => {
    expect(withDictated('make it ', 'bigger')).toBe('make it bigger');
  });

  it('leaves the typed text alone while nothing is heard yet', () => {
    expect(withDictated('make it', '')).toBe('make it');
  });
});
