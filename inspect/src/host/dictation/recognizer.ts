import type { Binding } from './engine';
import type { Transcript } from './whisper';

const SAMPLES_PER_MS = 16;

export type RecognizerPort = {
  binding: Binding;
  readPcm: (audio: string) => Promise<Int16Array>;
  cli: {
    transcribe: (audio: string) => Promise<Transcript | null>;
    partial: (audio: string, offsetMs: number) => Promise<string | null>;
  };
};

export function recognizerOf(port: RecognizerPort) {
  const withEngine = async (audio: string, offsetMs: number): Promise<Transcript | null> => {
    if (!(await port.binding.ready())) {
      return null;
    }
    const pcm = await port.readPcm(audio);

    return port.binding.transcribe(pcm.subarray(Math.min(pcm.length, offsetMs * SAMPLES_PER_MS)));
  };

  const engineLoaded = async () => {
    if (port.binding.loaded()) {
      return true;
    }
    void port.binding.warm();

    return false;
  };

  return {
    async transcribe(audio: string): Promise<Transcript | null> {
      const quick = (await engineLoaded()) ? await withEngine(audio, 0) : null;

      return quick ?? (await port.cli.transcribe(audio)) ?? withEngine(audio, 0);
    },

    async partial(audio: string, offsetMs: number): Promise<Transcript | null> {
      const heard = (await engineLoaded()) ? await withEngine(audio, offsetMs) : null;
      if (heard) {
        return heard;
      }
      const text = await port.cli.partial(audio, offsetMs);

      return text === null ? null : { text, segments: [] };
    }
  };
}
