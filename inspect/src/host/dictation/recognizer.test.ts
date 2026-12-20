import { describe, expect, it } from 'vitest';
import { recognizerOf, type RecognizerPort } from './recognizer';

const SAMPLES_PER_MS = 16;
const heard = { text: 'ciao a tutti', segments: [{ text: 'ciao a tutti', t: 0, d: 900 }] };

function rig(options: { binding?: boolean; loaded?: boolean; cli?: boolean } = {}) {
  const { binding = true, loaded = true, cli = true } = options;
  let warmed = 0;
  const isLoaded = loaded;
  const seen = { pcm: [] as Int16Array[], cli: [] as string[] };
  const port: RecognizerPort = {
    binding: {
      ready: async () => binding,
      loaded: () => isLoaded,
      warm: async () => {
        warmed += 1;
      },
      transcribe: async (pcm) => {
        seen.pcm.push(pcm);
        return heard;
      }
    },
    readPcm: async () => Int16Array.from({ length: 20 * 1000 * SAMPLES_PER_MS }, (_, i) => i % 100),
    cli: {
      transcribe: async (audio) => {
        seen.cli.push(audio);
        return cli ? { text: 'from cli', segments: [] } : null;
      },
      partial: async (audio) => {
        seen.cli.push(audio);
        return cli ? 'partial from cli' : null;
      }
    }
  };

  return { recognizer: recognizerOf(port), seen, warmed: () => warmed };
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

    expect(await t.recognizer.partial('/p/a.caf', 12_000)).toEqual(heard);
    expect(t.seen.pcm[0].length).toBe(8_000 * SAMPLES_PER_MS);
    expect(t.seen.pcm[0][0]).toBe((12_000 * SAMPLES_PER_MS) % 100);
  });

  it('falls back to the whisper program when the npm engine is not there', async () => {
    const t = rig({ binding: false });

    expect(await t.recognizer.transcribe('/p/a.caf')).toEqual({ text: 'from cli', segments: [] });
    expect(await t.recognizer.partial('/p/a.caf', 0)).toEqual({ text: 'partial from cli', segments: [] });
    expect(t.seen.pcm).toEqual([]);
  });

  it('falls back when the npm engine cannot transcribe', async () => {
    const t = rig();
    t.seen.pcm.length = 0;
    const broken = recognizerOf({
      binding: { ready: async () => true, loaded: () => true, warm: async () => undefined, transcribe: async () => null },
      readPcm: async () => new Int16Array(1),
      cli: { transcribe: async () => ({ text: 'from cli', segments: [] }), partial: async () => 'p' }
    });

    expect(await broken.transcribe('/p/a.caf')).toEqual({ text: 'from cli', segments: [] });
  });

  it('uses the whisper program while the engine is still loading its model, and starts the load', async () => {
    const t = rig({ loaded: false });

    expect(await t.recognizer.transcribe('/p/a.caf')).toEqual({ text: 'from cli', segments: [] });
    expect(await t.recognizer.partial('/p/a.caf', 0)).toEqual({ text: 'partial from cli', segments: [] });
    expect(t.warmed()).toBeGreaterThan(0);
    expect(t.seen.pcm).toEqual([]);
  });

  it('gives no live words at once, rather than waiting, while the model loads and there is no program', async () => {
    const t = rig({ loaded: false, cli: false });

    expect(await t.recognizer.partial('/p/a.caf', 0)).toBeNull();
    expect(t.seen.pcm).toEqual([]);
  });

  it('waits for the engine for the final text when there is no program', async () => {
    const t = rig({ loaded: false, cli: false });

    expect(await t.recognizer.transcribe('/p/a.caf')).toEqual(heard);
  });
});
