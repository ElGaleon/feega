export const SAMPLE_RATE = 16_000;
export const CHUNK_MS = 100;

const MS = 1000;
const CHUNK_SAMPLES = (SAMPLE_RATE * CHUNK_MS) / MS;
const INT16_MAX = 32767;
const INT16_MIN = -32768;
const LEVEL_GAIN = 6;

const toInt16 = (sample: number) => Math.max(INT16_MIN, Math.min(INT16_MAX, Math.round(sample * INT16_MAX)));

export function chunkerOf(inputRate: number, onChunk: (pcm: Int16Array) => void) {
  const step = inputRate / SAMPLE_RATE;
  let pending: number[] = [];
  let position = 0;
  let carry: number | null = null;

  const emit = () => {
    while (pending.length >= CHUNK_SAMPLES) {
      onChunk(Int16Array.from(pending.splice(0, CHUNK_SAMPLES)));
    }
  };

  return {
    push(frames: Float32Array): number {
      let energy = 0;
      for (const sample of frames) {
        energy += sample * sample;
      }
      const stream = carry === null ? frames : Float32Array.of(carry, ...frames);
      const last = stream.length - 1;
      while (position <= last) {
        const from = Math.floor(position);
        const blend = position - from;
        pending.push(toInt16(stream[from] * (1 - blend) + stream[Math.min(from + 1, last)] * blend));
        position += step;
      }
      if (last >= 0) {
        carry = stream[last];
        position -= last;
      }
      emit();

      return Math.min(1, Math.sqrt(energy / Math.max(frames.length, 1)) * LEVEL_GAIN);
    },

    flush() {
      emit();
      if (pending.length > 0) {
        onChunk(Int16Array.from(pending));
        pending = [];
      }
    }
  };
}
