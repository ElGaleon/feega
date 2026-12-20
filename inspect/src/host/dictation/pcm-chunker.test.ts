import { describe, expect, it } from 'vitest';
import { chunkerOf } from './pcm-chunker';

const CHUNK_SAMPLES = 1600;

const sine = (count: number, amplitude = 0.5) => Float32Array.from({ length: count }, (_, i) => amplitude * Math.sin(i / 10));

function rig(sampleRate: number) {
  const chunks: Int16Array[] = [];
  const chunker = chunkerOf(sampleRate, (pcm) => void chunks.push(pcm));

  return { chunker, chunks };
}

describe('the PCM chunker', () => {
  it('cuts 16 kHz input into chunks of 100 ms', () => {
    const t = rig(16_000);
    t.chunker.push(sine(CHUNK_SAMPLES * 2 + 100));

    expect(t.chunks.map((chunk) => chunk.length)).toEqual([CHUNK_SAMPLES, CHUNK_SAMPLES]);
  });

  it('keeps the rest for the next push, so no sample is lost or repeated', () => {
    const t = rig(16_000);
    const frames = sine(CHUNK_SAMPLES * 2);
    t.chunker.push(frames.subarray(0, 1000));
    t.chunker.push(frames.subarray(1000));

    expect(t.chunks).toHaveLength(2);
    expect(t.chunks[0][0]).toBe(Math.round(frames[0] * 32767));
    expect(t.chunks[1][0]).toBe(Math.round(frames[CHUNK_SAMPLES] * 32767));
  });

  it.each([48_000, 44_100])('resamples %i Hz input to 16 kHz', (rate) => {
    const t = rig(rate);
    t.chunker.push(sine(rate));
    t.chunker.flush();

    expect(t.chunks.reduce((sum, chunk) => sum + chunk.length, 0)).toBeCloseTo(16_000, -1);
  });

  it('keeps the shape of a tone when resampling', () => {
    const t = rig(48_000);
    const tone = Float32Array.from({ length: 48_000 }, (_, i) => Math.sin((2 * Math.PI * 440 * i) / 48_000));
    t.chunker.push(tone);
    const out = t.chunks.flatMap((chunk) => [...chunk]);
    const crossings = out.slice(1).filter((sample, i) => (sample >= 0) !== (out[i] >= 0)).length;

    expect(crossings / 2).toBeGreaterThan(430);
    expect(crossings / 2).toBeLessThan(450);
  });

  it('clips instead of wrapping around', () => {
    const t = rig(16_000);
    t.chunker.push(Float32Array.from({ length: CHUNK_SAMPLES }, (_, i) => (i % 2 ? 3 : -3)));

    expect([...new Set(t.chunks[0])].sort((a, b) => a - b)).toEqual([-32768, 32767]);
  });

  it('flushes what is left as a short last chunk, once', () => {
    const t = rig(16_000);
    t.chunker.push(sine(500));
    t.chunker.flush();
    t.chunker.flush();

    expect(t.chunks.map((chunk) => chunk.length)).toEqual([500]);
  });

  it('measures a level from 0 for silence up to 1 for a loud voice', () => {
    const t = rig(16_000);

    expect(t.chunker.push(new Float32Array(CHUNK_SAMPLES))).toBe(0);
    expect(t.chunker.push(sine(CHUNK_SAMPLES, 0.9))).toBe(1);
    expect(t.chunker.push(sine(CHUNK_SAMPLES, 0.05))).toBeGreaterThan(0);
    expect(t.chunker.push(sine(CHUNK_SAMPLES, 0.05))).toBeLessThan(1);
  });
});
