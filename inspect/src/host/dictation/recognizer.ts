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

  return {
    async transcribe(audio: string): Promise<Transcript | null> {
      return (await withEngine(audio, 0)) ?? port.cli.transcribe(audio);
    },

    async partial(audio: string, offsetMs: number): Promise<string | null> {
      const heard = await withEngine(audio, offsetMs);

      return heard ? heard.text : port.cli.partial(audio, offsetMs);
    }
  };
}
