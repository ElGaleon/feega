import { execFile } from 'node:child_process';
import { mkdir, open, readFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { ViewMessage } from '../../messages';
import { DictationState, ToView } from '../../messages';
import { macSupported, type MacPort } from './dictation-macos';
import { bindingOf, installArgsOf, nativeLoader, pcmOfWav, prefixOf } from './engine';
import { childEnvOf } from '../child-env';
import { fetchTo, place, VOICE_MODEL } from './voice-fetch';
import { voiceSetup } from './voice-setup';
import { findModel, modelDirOf, type WhisperPort } from './whisper';

const run = promisify(execFile);

const BREW_PATHS = ['/opt/homebrew/bin/brew', '/usr/local/bin/brew'];
const BREW_OUTPUT_MAX_BYTES = 64 * 1024 * 1024;
const LOCK_FILE = 'whisper.lock';
const LOCK_STALE_MS = 30 * 60 * 1000;
const NO_AUTO_SETUP_ENV = 'FEEGA_NO_AUTO_SETUP';
const FLAG_ON = '1';
const EXISTS = 'EEXIST';

function lockOf(whisper: WhisperPort) {
  const dir = modelDirOf(whisper);
  const file = join(dir, LOCK_FILE);

  const created = async () => {
    await mkdir(dir, { recursive: true });
    const handle = await open(file, 'wx').catch((error: NodeJS.ErrnoException) => (error.code === EXISTS ? null : Promise.reject(error)));
    await handle?.writeFile(String(process.pid));
    await handle?.close();

    return handle !== null;
  };

  const abandoned = async () => {
    const info = await stat(file).catch(() => null);

    return info !== null && Date.now() - info.mtimeMs > LOCK_STALE_MS;
  };

  return {
    take: async () => {
      if (await created()) {
        return true;
      }
      if (!(await abandoned())) {
        return false;
      }
      await rm(file, { force: true });

      return created();
    },
    release: () => rm(file, { force: true })
  };
}

async function brewOf(whisper: WhisperPort): Promise<string | null> {
  const found = await Promise.all(BREW_PATHS.map(async (path) => ((await whisper.exists(path)) ? path : null)));

  return found.find((path) => path !== null) ?? null;
}

const SAMPLE_RATE = '16000';

export async function pcmOfRecording(mac: MacPort, audio: string): Promise<Int16Array> {
  const wav = `${audio.replace(/\.[^.]+$/, '')}.wav`;
  try {
    await mac.exec('afconvert', ['-f', 'WAVE', '-d', `LEI16@${SAMPLE_RATE}`, '-c', '1', audio, wav]);

    return pcmOfWav(await readFile(wav));
  } finally {
    await rm(wav, { force: true });
  }
}

const TOOLS_NOTICE = 'Voice needs Apple command line tools. Run in Terminal: xcode-select --install';

export function machineBinding(whisper: WhisperPort) {
  const prefix = prefixOf(modelDirOf(whisper));
  const binding = bindingOf(nativeLoader(prefix), () => findModel(whisper));

  return {
    ...binding,
    install: async () => {
      const args = installArgsOf(prefix, process.platform, process.arch);
      if (!args) {
        return false;
      }
      await run('npm', args, { env: childEnvOf(process.env), shell: process.platform === 'win32', maxBuffer: BREW_OUTPUT_MAX_BYTES });

      return binding.ready();
    }
  };
}

export const machineSetup = (whisper: WhisperPort, mac: MacPort, post: (message: ViewMessage) => void, binding: ReturnType<typeof machineBinding>) => {
  const setup = voiceSetup({
    platform: mac.platform,
    whisper,
    model: VOICE_MODEL,
    binding,
    brewPath: () => brewOf(whisper),
    exec: (command, args) => run(command, args, { maxBuffer: BREW_OUTPUT_MAX_BYTES }),
    download: fetchTo,
    place,
    post,
    autoSetup: whisper.env[NO_AUTO_SETUP_ENV] !== FLAG_ON,
    lock: lockOf(whisper)
  });

  const captureReady = async () => mac.platform === 'darwin' && (await macSupported(mac));

  return {
    auto: async () => ((await captureReady()) ? setup.auto() : undefined),

    readiness: async () => {
      if (mac.platform !== 'darwin') {
        return DictationState.Unavailable;
      }

      return (await captureReady()) ? setup.readiness() : DictationState.NeedsSetup;
    },

    ready: async () => {
      if (mac.platform !== 'darwin') {
        return false;
      }
      if (await captureReady()) {
        return setup.ready();
      }
      post({ kind: ToView.Dictation, state: DictationState.NeedsSetup, notice: TOOLS_NOTICE });

      return false;
    }
  };
};
