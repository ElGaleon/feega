import { createRequire } from 'node:module';
import { join } from 'node:path';
import { MicDenied, type AudioSource } from './capture';
import { MIC_PACKAGE } from './engine';

const FRAMES_PER_BUFFER = 4096;
const MONO = 1;
const MUTED = 0;
const DENIED = /notallowed|denied|permission/i;

type Node = { connect: (to: Node) => void; disconnect: () => void };

type WebAudio = {
  AudioContext: new () => {
    sampleRate: number;
    destination: Node;
    createMediaStreamSource: (stream: unknown) => Node;
    createScriptProcessor: (size: number, inputs: number, outputs: number) => Node & { onaudioprocess: ((event: { inputBuffer: { getChannelData: (channel: number) => Float32Array } }) => void) | null };
    createGain: () => Node & { gain: { value: number } };
    close: () => Promise<void>;
  };
  mediaDevices: { getUserMedia: (constraints: { audio: boolean }) => Promise<{ getTracks: () => { stop: () => void }[] }> };
};

export const micLoader = (prefix: string) => (): WebAudio | null => {
  try {
    return createRequire(join(prefix, 'node_modules', '_'))(MIC_PACKAGE) as WebAudio;
  } catch {
    return null;
  }
};

export function nodeMic(load: () => WebAudio | null) {
  return async (): Promise<AudioSource> => {
    const audio = load();
    if (!audio) {
      throw new Error('microphone package missing');
    }
    const context = new audio.AudioContext();
    let stream: Awaited<ReturnType<WebAudio['mediaDevices']['getUserMedia']>> | null = null;

    return {
      rate: context.sampleRate,

      async start(frames) {
        stream = await audio.mediaDevices.getUserMedia({ audio: true }).catch((error: Error) => Promise.reject(DENIED.test(`${error.name} ${error.message}`) ? new MicDenied() : error));
        const input = context.createMediaStreamSource(stream);
        const processor = context.createScriptProcessor(FRAMES_PER_BUFFER, MONO, MONO);
        const silent = context.createGain();
        silent.gain.value = MUTED;
        processor.onaudioprocess = (event) => frames(Float32Array.from(event.inputBuffer.getChannelData(0)));
        input.connect(processor);
        processor.connect(silent);
        silent.connect(context.destination);
      },

      stop() {
        stream?.getTracks().forEach((track) => track.stop());
        void context.close().catch(() => undefined);
      }
    };
  };
}
