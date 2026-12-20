import { describe, expect, it } from 'vitest';
import { streamerOf } from './streamer';
import type { Transcript } from './whisper';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const said = (text: string, segments: { text: string; t: number; d: number }[] = []): Transcript => ({ text, segments });

function rig(heard: () => Transcript | null = () => said('make this')) {
  const offsets: number[] = [];
  const texts: string[] = [];
  let now = 0;
  let tick: () => void = () => undefined;
  let cancelled = 0;
  const stream = streamerOf({
    partial: async (_audio, offset) => (offsets.push(offset), heard()),
    every: (run) => ((tick = run), () => void cancelled++),
    clock: () => now
  });
  const pass = async (at: number) => ((now = at), tick(), await settle());

  return { stream, offsets, texts, pass, cancelled: () => cancelled, on: (text: string) => void texts.push(text) };
}

describe('the live streamer', () => {
  it('re-reads the growing recording on every tick, and shows a changed text', async () => {
    const guesses = [said('make this'), said('make this one')];
    const t = rig(() => guesses.shift() ?? null);
    t.stream('/p/audio.wav', t.on);
    await t.pass(1500);
    await t.pass(2000);

    expect(t.texts).toEqual(['make this', 'make this one']);
  });

  it('does not repeat a text that did not change', async () => {
    const t = rig();
    t.stream('/p/audio.wav', t.on);
    await t.pass(1500);
    await t.pass(2000);
    await t.pass(2500);

    expect(t.texts).toEqual(['make this']);
  });

  it('waits for a second of sound before guessing, so silence never becomes words', async () => {
    const t = rig();
    t.stream('/p/audio.wav', t.on);
    await t.pass(300);

    expect(t.offsets).toEqual([]);
    expect(t.texts).toEqual([]);
  });

  it('keeps a word it has shown from changing under the reader', async () => {
    const guesses = [said('send the'), said('send the email'), said('Send the e-mail now')];
    const t = rig(() => guesses.shift() ?? null);
    t.stream('/p/audio.wav', t.on);
    await t.pass(1500);
    await t.pass(2000);
    await t.pass(2500);

    expect(t.texts.at(-1)).toBe('send the e-mail now');
  });

  it('keeps the context short on a long take: confirmed segments move out of the window and stay on screen', async () => {
    const long = said('one two three four five six', [
      { text: 'one two three', t: 0, d: 8000 },
      { text: 'four five', t: 8000, d: 8000 },
      { text: 'six', t: 16_000, d: 2000 }
    ]);
    const tail = said('six seven', [{ text: 'six seven', t: 0, d: 2000 }]);
    const guesses = [long, tail, tail];
    const t = rig(() => guesses.shift() ?? null);
    t.stream('/p/audio.wav', t.on);
    await t.pass(18_000);
    await t.pass(18_500);
    await t.pass(20_000);

    expect(t.offsets).toEqual([0, 16_000, 16_000]);
    expect(t.texts.at(-1)).toBe('one two three four five six seven');
  });

  it('never runs two passes at once', async () => {
    const texts: string[] = [];
    let calls = 0;
    let release: () => void = () => undefined;
    const slow = streamerOf({
      partial: () => (calls++, new Promise((resolve) => (release = () => resolve(said('x'))))),
      every: (run) => (run(), run(), () => undefined),
      clock: (() => {
        const times = [0, 5000, 5000];
        return () => times.shift() ?? 5000;
      })()
    });
    slow('/p/audio.wav', (text) => void texts.push(text));
    release();
    await settle();

    expect(calls).toBe(1);
    expect(texts).toEqual(['x']);
  });

  it('drops the trailing dots whisper adds to an unfinished sentence', async () => {
    const t = rig(() => said('Hello, I would like to...'));
    t.stream('/p/audio.wav', t.on);
    await t.pass(1500);

    expect(t.texts).toEqual(['Hello, I would like to']);
  });

  it('says nothing for silence', async () => {
    const t = rig(() => said(''));
    t.stream('/p/audio.wav', t.on);
    await t.pass(1500);

    expect(t.texts).toEqual([]);
  });

  it('drops a pass that finishes after stopping', async () => {
    const t = rig();
    const stop = t.stream('/p/audio.wav', t.on);
    stop();
    await t.pass(1500);

    expect(t.cancelled()).toBe(1);
    expect(t.texts).toEqual([]);
  });
});
