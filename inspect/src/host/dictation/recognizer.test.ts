import { describe, expect, it } from 'vitest';
import { recognizerOf, type RecognizerPort } from './recognizer';

const SAMPLES_PER_MS = 16;
const heard = { text: 'ciao a tutti', segments: [{ text: 'ciao a tutti', t: 0, d: 900 }] };

function rig(options: { binding?: boolean } = {}) {
  const { binding = true } = options;
  const seen = { pcm: [] as Int16Array[], cli: [] as string[] };
  const port: RecognizerPort = {
    binding: {
      ready: async () => binding,
      transcribe: async (pcm) => {
        seen.pcm.push(pcm);
        return heard;
      }
    },
    readPcm: async () => Int16Array.from({ length: 20 * 1000 * SAMPLES_PER_MS }, (_, i) => i % 100),
    cli: {
      transcribe: async (audio) => {
        seen.cli.push(audio);
        return { text: 'from cli', segments: [] };
      },
      partial: async (audio) => {
        seen.cli.push(audio);
        return 'partial from cli';
      }
    }
  };

  return { recognizer: recognizerOf(port), seen };
}

describe('the recognizer', () => {
  it('transcribes a whole recording with the npm engine', async () => {
    const t = rig();

    expect(await t.recognizer.transcribe('/p/a.caf')).toEqual(heard);
    expect(t.seen.pcm[0].length).toBe(20 * 1000 * SAMPLES_PER_MS);
    expect(t.seen.cli).toEqual([]);
  });

  it('reads only the tail of a growing recording for a partial', async () => {
    const t = rig();

    expect(await t.recognizer.partial('/p/a.caf', 12_000)).toBe('ciao a tutti');
    expect(t.seen.pcm[0].length).toBe(8_000 * SAMPLES_PER_MS);
    expect(t.seen.pcm[0][0]).toBe((12_000 * SAMPLES_PER_MS) % 100);
  });

  it('falls back to the whisper program when the npm engine is not there', async () => {
    const t = rig({ binding: false });

    expect(await t.recognizer.transcribe('/p/a.caf')).toEqual({ text: 'from cli', segments: [] });
    expect(await t.recognizer.partial('/p/a.caf', 0)).toBe('partial from cli');
    expect(t.seen.pcm).toEqual([]);
  });

  it('falls back when the npm engine cannot transcribe', async () => {
    const t = rig();
    t.seen.pcm.length = 0;
    const broken = recognizerOf({
      binding: { ready: async () => true, transcribe: async () => null },
      readPcm: async () => new Int16Array(1),
      cli: { transcribe: async () => ({ text: 'from cli', segments: [] }), partial: async () => 'p' }
    });

    expect(await broken.transcribe('/p/a.caf')).toEqual({ text: 'from cli', segments: [] });
  });
});
