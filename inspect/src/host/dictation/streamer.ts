import { stabiliserOf } from './stabiliser';
import type { Transcript } from './whisper';

export type StreamerPort = {
  partial: (audio: string, offsetMs: number) => Promise<Transcript | null>;
  every: (run: () => void) => () => void;
  clock: () => number;
};

export type Streamer = (audio: string, onText: (text: string) => void) => () => void;

const MIN_AUDIO_MS = 800;
const UNFINISHED = /\s*(\.\.\.|…)$/;
const MAX_WINDOW_MS = 15_000;

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

export const streamerOf = (port: StreamerPort): Streamer => (audio, onText) => {
  const began = port.clock();
  const stable = stabiliserOf();
  let windowStart = 0;
  let shown = '';
  let busy = false;
  let over = false;

  const show = (text: string) => {
    if (text && text !== shown && !over) {
      shown = text;
      onText(text);
    }
  };

  function slid(heard: Transcript, elapsed: number): string | null {
    const last = heard.segments.at(-1);
    if (elapsed - windowStart <= MAX_WINDOW_MS || heard.segments.length < 2 || !last) {
      return null;
    }
    const confirmed = heard.segments.slice(0, -1).map((segment) => segment.text).join(' ');
    windowStart += last.t;

    return stable.commit(wordCount(confirmed));
  }

  async function pass() {
    const elapsed = port.clock() - began;
    if (busy || over || elapsed < MIN_AUDIO_MS) {
      return;
    }
    busy = true;
    const heard = await port.partial(audio, windowStart).catch(() => null);
    busy = false;
    if (!heard || over || !heard.text) {
      return;
    }
    show(stable.push(heard.text.replace(UNFINISHED, '')));
    const moved = slid(heard, elapsed);
    moved && show(moved);
  }

  const cancel = port.every(() => void pass());

  return () => {
    over = true;
    cancel();
  };
};
