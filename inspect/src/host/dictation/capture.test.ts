import { describe, expect, it } from 'vitest';
import { captureSpawn, MicDenied, wavOfPcm, type AudioSource, type LiveTakes } from './capture';
import { HelperError, HelperEventKind, type HelperEvent } from './dictation-events';
import { pcmOfWav } from './engine';

const SECOND = 16_000;

function rig(options: { start?: (frames: (data: Float32Array) => void) => Promise<void> } = {}) {
  const events: HelperEvent[] = [];
  const written = new Map<string, Buffer>();
  const live: LiveTakes = new Map();
  let feed: (data: Float32Array) => void = () => undefined;
  let stopped = 0;
  const source: AudioSource = {
    rate: 16_000,
    start: async (frames) => {
      feed = frames;
      await options.start?.(frames);
    },
    stop: () => void (stopped += 1)
  };
  const spawn = captureSpawn({ source: async () => source, write: async (path, data) => void written.set(path, data), live });

  return { spawn, events, written, live, feed: (data: Float32Array) => feed(data), stopped: () => stopped, kinds: () => events.map((event) => event.kind) };
}

const tone = (count: number) => Float32Array.from({ length: count }, (_, i) => 0.4 * Math.sin(i / 8));

describe('the WAV file of a take', () => {
  it('holds the samples as 16 kHz mono, readable back', () => {
    const wav = wavOfPcm(Int16Array.from([1, -2, 300]));

    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.readUInt32LE(24)).toBe(16_000);
    expect(wav.readUInt16LE(22)).toBe(1);
    expect([...pcmOfWav(wav)]).toEqual([1, -2, 300]);
  });
});

describe('capturing from the microphone of the machine', () => {
  it('says ready when audio starts, then levels while it comes', async () => {
    const t = rig();
    await t.spawn((event) => t.events.push(event), '/p/audio.wav');
    t.feed(tone(1600));

    expect(t.kinds()).toEqual([HelperEventKind.Ready, HelperEventKind.Level]);
  });

  it('keeps the take in memory while recording, for live words', async () => {
    const t = rig();
    await t.spawn((event) => t.events.push(event), '/p/audio.wav');
    t.feed(tone(SECOND));

    expect(t.live.get('/p/audio.wav')!().length).toBe(SECOND);
  });

  it('writes the recording as a WAV file on stop, then exits', async () => {
    const t = rig();
    const helper = await t.spawn((event) => t.events.push(event), '/p/audio.wav');
    t.feed(tone(SECOND));
    helper.stop();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(t.stopped()).toBe(1);
    expect(pcmOfWav(t.written.get('/p/audio.wav')!).length).toBe(SECOND);
    expect(t.kinds().at(-1)).toBe(HelperEventKind.Exit);
    expect(t.live.size).toBe(0);
  });

  it('stops only once', async () => {
    const t = rig();
    const helper = await t.spawn((event) => t.events.push(event), '/p/audio.wav');
    helper.stop();
    helper.stop();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(t.stopped()).toBe(1);
    expect(t.kinds().filter((kind) => kind === HelperEventKind.Exit)).toHaveLength(1);
  });

  it('reports denied microphone access, then exits', async () => {
    const t = rig({ start: async () => Promise.reject(new MicDenied()) });
    await t.spawn((event) => t.events.push(event), '/p/audio.wav');

    expect(t.events).toEqual([{ kind: HelperEventKind.Error, code: HelperError.Denied }, { kind: HelperEventKind.Exit }]);
  });

  it('reports no input when the microphone cannot open', async () => {
    const t = rig({ start: async () => Promise.reject(new Error('no device')) });
    await t.spawn((event) => t.events.push(event), '/p/audio.wav');

    expect(t.events).toEqual([{ kind: HelperEventKind.Error, code: HelperError.NoInput }, { kind: HelperEventKind.Exit }]);
  });

  it('writes nothing when the microphone never opened', async () => {
    const t = rig({ start: async () => Promise.reject(new Error('no device')) });
    await t.spawn((event) => t.events.push(event), '/p/audio.wav');

    expect(t.written.size).toBe(0);
  });
});
