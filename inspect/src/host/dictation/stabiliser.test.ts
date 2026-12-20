import { describe, expect, it } from 'vitest';
import { stabiliserOf } from './stabiliser';

describe('the partial stabiliser', () => {
  it('shows the first guess as it is', () => {
    expect(stabiliserOf().push('make this')).toBe('make this');
  });

  it('keeps showing what two guesses agree on, even when the end changes', () => {
    const s = stabiliserOf();
    s.push('make this one');
    s.push('make this one bigger');

    expect(s.push('make this one bigger and')).toBe('make this one bigger and');
    expect(s.push('make this one bigger and blue')).toBe('make this one bigger and blue');
  });

  it('never changes a word that two guesses agreed on', () => {
    const s = stabiliserOf();
    s.push('make this one');
    s.push('make this one bigger');

    expect(s.push('Make this won bigger')).toBe('make this one bigger');
  });

  it('lets the unconfirmed tail change freely', () => {
    const s = stabiliserOf();
    s.push('send the');
    s.push('send the email');

    expect(s.push('send the e-mail now')).toBe('send the e-mail now');
  });

  it('ignores case and punctuation when two guesses are compared', () => {
    const s = stabiliserOf();
    s.push('hello world');
    s.push('Hello, world and');

    expect(s.push('hello world and more')).toBe('Hello, world and more');
  });

  it('does not lose confirmed words when the next guess is shorter', () => {
    const s = stabiliserOf();
    s.push('one two three');
    s.push('one two three four');

    expect(s.push('one two')).toBe('one two three');
  });

  it('works on languages written without spaces', () => {
    const s = stabiliserOf();
    s.push('今日は天気');
    s.push('今日は天気がいい');

    expect(s.push('今日は天気がいいです')).toBe('今日は天気がいいです');
  });

  it('keeps what was committed, and goes on with the new window', () => {
    const s = stabiliserOf();
    s.push('one two three four five');
    s.push('one two three four five six');

    expect(s.commit(4)).toBe('one two three four five six');
    expect(s.push('five six')).toBe('one two three four five six');
    expect(s.push('five six seven')).toBe('one two three four five six seven');
  });

  it('shows only the committed part and the tail right after a commit', () => {
    const s = stabiliserOf();
    s.push('a b c d');

    expect(s.commit(2)).toBe('a b c d');
  });

  it('commits more than it has without breaking', () => {
    const s = stabiliserOf();
    s.push('a b');

    expect(s.commit(10)).toBe('a b');
  });

  it('keeps the punctuation that follows the last committed word', () => {
    const s = stabiliserOf();
    s.push('It is blue. Make it bigger');

    expect(s.commit(3)).toBe('It is blue. Make it bigger');
    expect(s.push('Make it bigger now')).toBe('It is blue. Make it bigger now');
  });
});
