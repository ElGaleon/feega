import { describe, expect, it } from 'vitest';
import { bindingOf, installArgsOf, isWav, pcmOfWav, platformPackageOf, type Native } from './engine';

const wavOf = (samples: number[]) => {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, i) => data.writeInt16LE(sample, i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);

  return Buffer.concat([header, data]);
};

describe('the prebuilt package for each system', () => {
  it.each([
    ['darwin', 'arm64', '@fugood/node-whisper-darwin-arm64'],
    ['darwin', 'x64', '@fugood/node-whisper-darwin-x64'],
    ['linux', 'x64', '@fugood/node-whisper-linux-x64'],
    ['linux', 'arm64', '@fugood/node-whisper-linux-arm64'],
    ['win32', 'x64', '@fugood/node-whisper-win32-x64'],
    ['win32', 'arm64', '@fugood/node-whisper-win32-arm64']
  ] as const)('%s %s', (platform, arch, name) => {
    expect(platformPackageOf(platform, arch)).toBe(name);
  });

  it('is none where there is no prebuilt binary', () => {
    expect(platformPackageOf('freebsd', 'x64')).toBeNull();
    expect(platformPackageOf('linux', 'ia32')).toBeNull();
  });

  it('installs the engine and its package into the given folder', () => {
    const args = installArgsOf('/home/u/.feega/whisper/npm', 'linux', 'x64')!;

    expect(args).toEqual(expect.arrayContaining(['install', '--prefix', '/home/u/.feega/whisper/npm', '--omit=optional']));
    expect(args.filter((arg) => arg.startsWith('@fugood/'))).toEqual([expect.stringMatching(/^@fugood\/whisper\.node@\d/), expect.stringMatching(/^@fugood\/node-whisper-linux-x64@\d/)]);
  });

  it.each(['linux', 'win32'] as const)('adds the microphone package on %s, where the host captures the sound', (platform) => {
    expect(installArgsOf('/x', platform, 'x64')).toContainEqual(expect.stringMatching(/^node-web-audio-api@\d/));
  });

  it('leaves the microphone package out on macOS, where the helper captures', () => {
    expect(installArgsOf('/x', 'darwin', 'arm64')!.some((arg) => arg.startsWith('node-web-audio-api'))).toBe(false);
  });

  it('has nothing to install where there is no prebuilt binary', () => {
    expect(installArgsOf('/x', 'freebsd', 'x64')).toBeNull();
  });
});

describe('reading the samples of a wav file', () => {
  it('tells a wav file from another audio file', () => {
    expect(isWav(wavOf([1]))).toBe(true);
    expect(isWav(Buffer.from('caff\0\0\0\0'))).toBe(false);
  });

  it('skips the header and gives the 16 bit samples', () => {
    expect([...pcmOfWav(wavOf([1, -2, 300]))]).toEqual([1, -2, 300]);
  });

  it('finds the data after extra chunks', () => {
    const extra = Buffer.concat([Buffer.from('LIST'), Buffer.from([4, 0, 0, 0]), Buffer.from('abcd')]);
    const plain = wavOf([5, 6]);
    const wav = Buffer.concat([plain.subarray(0, 36), extra, plain.subarray(36)]);

    expect([...pcmOfWav(wav)]).toEqual([5, 6]);
  });
});

describe('the npm engine', () => {
  const fake = () => {
    const seen = { models: [] as string[], audio: [] as Int16Array[], options: [] as object[], inits: 0 };
    const native: Native = {
      loadWhisperModule: async () => ({}),
      initWhisper: async ({ filePath }) => {
        seen.inits += 1;
        seen.models.push(filePath);

        return {
          transcribeData: (data, options) => {
            seen.audio.push(new Int16Array(data));
            seen.options.push(options);

            return { promise: Promise.resolve({ result: ' ciao a tutti', segments: [{ text: ' ciao', t0: 100, t1: 400 }, { text: ' a tutti', t0: 400, t1: 900 }] }) };
          }
        };
      }
    };

    return { seen, native };
  };

  it('transcribes samples without choosing a language, with timed words in milliseconds', async () => {
    const { seen, native } = fake();
    const engine = bindingOf(async () => native, async () => '/m/ggml-small.bin');
    const heard = await engine.transcribe(Int16Array.from([1, 2, 3]));

    expect([...seen.audio[0]]).toEqual([1, 2, 3]);
    expect(seen.options[0]).not.toHaveProperty('language');
    expect(heard).toEqual({ text: 'ciao a tutti', segments: [{ text: 'ciao', t: 100, d: 300 }, { text: 'a tutti', t: 400, d: 500 }] });
  });

  it('loads the model once for many transcriptions', async () => {
    const { seen, native } = fake();
    const engine = bindingOf(async () => native, async () => '/m/ggml-small.bin');
    await engine.transcribe(new Int16Array(1));
    await engine.transcribe(new Int16Array(1));

    expect(seen.inits).toBe(1);
    expect(seen.models).toEqual(['/m/ggml-small.bin']);
  });

  it('is loaded only once the model is in memory, and warm loads it without transcribing', async () => {
    const { seen, native } = fake();
    const engine = bindingOf(async () => native, async () => '/m/ggml-small.bin');

    expect(engine.loaded()).toBe(false);
    await engine.warm();
    expect(engine.loaded()).toBe(true);
    expect(seen.audio).toEqual([]);
  });

  it('does not try again to load a model that failed, so a broken engine cannot stall every pass', async () => {
    let tries = 0;
    const native: Native = { loadWhisperModule: async () => ({}), initWhisper: async () => (tries++, Promise.reject(new Error('no metal'))) };
    const engine = bindingOf(async () => native, async () => '/m/ggml-small.bin');

    expect(await engine.transcribe(new Int16Array(1))).toBeNull();
    expect(await engine.transcribe(new Int16Array(1))).toBeNull();
    expect(tries).toBe(1);
    expect(engine.loaded()).toBe(false);
  });

  it('reads samples out of a small wav file whose bytes sit at an odd offset', () => {
    const odd = Buffer.concat([Buffer.alloc(1), wavOf([7, 8, 9])]).subarray(1);

    expect([...pcmOfWav(odd)]).toEqual([7, 8, 9]);
  });

  it('is not ready when the package is not installed', async () => {
    const engine = bindingOf(async () => null, async () => '/m/ggml-small.bin');

    expect(await engine.ready()).toBe(false);
    expect(await engine.transcribe(new Int16Array(1))).toBeNull();
  });

  it('is not ready when the native addon cannot load on this system', async () => {
    const { native } = fake();
    const engine = bindingOf(async () => ({ ...native, loadWhisperModule: async () => Promise.reject(new Error('code signature invalid')) }), async () => '/m/ggml-small.bin');

    expect(await engine.ready()).toBe(false);
  });

  it('is ready once the package loads', async () => {
    expect(await bindingOf(async () => fake().native, async () => null).ready()).toBe(true);
  });

  it('gives null without a model', async () => {
    expect(await bindingOf(async () => fake().native, async () => null).transcribe(new Int16Array(1))).toBeNull();
  });
});
