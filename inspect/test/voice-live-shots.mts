import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { access as accessAsync, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openAcpAgent } from '../src/host/ai/acp-session.ts';
import { captureSpawn, type AudioSource, type LiveTakes } from '../src/host/dictation/capture.ts';
import { pcmOfWav } from '../src/host/dictation/engine.ts';
import { recognizerOf } from '../src/host/dictation/recognizer.ts';
import { streamerOf } from '../src/host/dictation/streamer.ts';
import { machineBinding, pcmOfRecording } from '../src/host/dictation/voice-machine.ts';
import type { WhisperPort } from '../src/host/dictation/whisper.ts';
import { openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR!;
const APP = process.env.INSPECT_APP_ROOT!;
const HOME = process.env.FEEGA_WHISPER_HOME!;
const CLIP = process.env.VOICE_CLIP!;
const TALK = process.env.VOICE_MODE === 'talk';
const FAKE = fileURLToPath(new URL('../src/host/ai/fake-acp-agent.mjs', import.meta.url));
const FRAME_SAMPLES = 1600;
const FRAME_MS = 100;
const POLL_MS = 100;
const STREAM_EVERY_MS = 400;
const TAIL_SILENCE_SAMPLES = 8000;
mkdirSync(SHOTS, { recursive: true });

const whisper: WhisperPort = { home: HOME, env: { FEEGA_WHISPER_HOME: HOME, PATH: '' }, exists: (p) => accessAsync(p).then(() => true, () => false), list: (d) => readdir(d).catch(() => []), exec: async () => undefined, read: (p) => readFile(p, 'utf8'), remove: async () => undefined };
const binding = machineBinding(whisper);
const live: LiveTakes = new Map();
const recognizer = recognizerOf({ binding, readPcm: (audio) => pcmOfRecording({ platform: 'linux', dir: HOME, exec: async () => undefined }, live, audio), cli: { transcribe: async () => null, partial: async () => null } });

const clip = pcmOfWav(readFileSync(CLIP));
const samples = Float32Array.from({ length: clip.length + TAIL_SILENCE_SAMPLES }, (_, i) => (i < clip.length ? clip[i] / 32768 : 0));
const speakingMs = (clip.length / 16_000) * 1000;
let timer: NodeJS.Timeout | null = null;
const source: AudioSource = {
  rate: 16_000,
  start: async (frames) => {
    let at = 0;
    timer = setInterval(() => {
      if (at < samples.length) {
        frames(samples.slice(at, at + FRAME_SAMPLES));
        at += FRAME_SAMPLES;
      }
    }, FRAME_MS);
  },
  stop: () => void (timer && clearInterval(timer))
};

const step = (name: string) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${name}`);
step('warming the engine');
await binding.transcribe(new Int16Array(16_000));
step('engine warm');
const stream = streamerOf({ partial: recognizer.partial, every: (run) => { const t = setInterval(run, STREAM_EVERY_MS); return () => clearInterval(t); }, clock: () => Date.now() });
const voice = { spawn: captureSpawn({ source: async () => source, write: async (path, data) => (await mkdir(dirname(path), { recursive: true }), writeFile(path, data)), live }), transcribe: recognizer.transcribe, stream, audioFile: 'audio.wav' };

const panel = await openPanel(APP, undefined, undefined, {
  env: () => ({ path: ['/bin'], home: '/none', exists: (p) => p === '/bin/opencode' || p === '/bin/gemini', appName: '', extensions: [] }),
  open: (_launch, deps) => openAcpAgent({ command: process.execPath, args: [FAKE] }, deps)
}, { voice });
step('panel open');
const { page } = panel;
const shot = (name: string) => page.screenshot({ path: join(SHOTS, `${name}.png`) });
await page.evaluate(() => {
  const w = window as unknown as { toHost: (m: { kind: string; text?: string }) => unknown; __sent: { kind: string; text?: string }[] };
  const original = w.toHost;
  w.__sent = [];
  w.toHost = (m) => (w.__sent.push({ kind: String(m.kind), text: m.text }), original(m));
});
const timeline: { ms: number; text: string }[] = [];

async function follow(read: () => Promise<string>, began: number, shots: string) {
  let taken = 0;
  const deadline = Date.now() + speakingMs + 15_000;
  let last = '';
  while (Date.now() < deadline) {
    const text = await read();
    if (text && text !== last) {
      last = text;
      timeline.push({ ms: Date.now() - began, text });
      const words = text.split(/\s+/).length;
      if (taken < 2 && words >= 3 + taken * 5) {
        taken += 1;
        await shot(`${shots}-${taken}`);
      }
    }
    if (Date.now() - began > speakingMs + 800) {
      return;
    }
    await page.waitForTimeout(POLL_MS);
  }
}

const openCanvas = async () => {
  await page.locator('[data-testid="layers-tab"]').click();
  await page.locator('[data-testid="page-row"]').first().waitFor();
  await page.locator('[data-testid=flows-mode]').click();
  await page.locator('[data-testid="pages-canvas"]').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="canvas-frame"]').length >= 1, undefined, { timeout: 90_000 });
  await page.keyboard.press('0');
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="canvas-frame"] iframe')].some((f) => f.getAttribute('data-ready') === 'true'), undefined, { timeout: 90_000 });
  await page.waitForTimeout(2500);
};

if (!TALK) {
  await openCanvas();
  const el = page.frameLocator('[data-testid="canvas-frame"] iframe').first().locator('h1, h2, p, a').first();
  const box = (await el.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.locator('[data-testid=ask-agent-pill]').waitFor({ timeout: 15_000 });
  step('selected');
  await page.locator('[data-testid=ask-agent-pill]').click();
  await page.locator('[data-testid=ai-agent-option][data-agent=opencode]').click({ timeout: 5000 }).catch(() => undefined);
  await page.locator('[data-testid=ai-input]').waitFor({ timeout: 20_000 });
  const input = page.locator('[data-testid=ai-input]');
  await page.locator('[data-testid=ai-mic]').waitFor({ timeout: 10_000 });
  step('agent ready');
  const began = Date.now();
  await page.locator('[data-testid=ai-mic]').click();
  await follow(() => input.inputValue(), began, 'dictation-live');
  await page.locator('[data-testid=ai-mic]').click();
  await page.waitForFunction(() => (document.querySelector('[data-testid=ai-input]') as HTMLTextAreaElement).value.length > 0, undefined, { timeout: 20_000 });
  await page.waitForTimeout(3000);
  const final = await input.inputValue();
  await shot('dictation-final');
  writeFileSync(join(SHOTS, 'dictation-timeline.json'), JSON.stringify({ timeline, final }, null, 1));
  assert.ok(timeline.length > 2, 'the words appear in more than two steps');
  console.log(JSON.stringify({ firstWordMs: timeline[0]?.ms, steps: timeline.length, final }, null, 1));
} else {
  const talkButton = page.locator('[data-testid=talk-button]');
  const began = Date.now();
  await talkButton.click();
  const liveText = page.locator('[data-testid=talk-live]');
  await follow(async () => ((await liveText.count()) ? liveText.innerText() : ''), began, 'talk-live');
  await shot('talk-end');
  await talkButton.click();
  const seen = new Set<string>();
  for (let i = 0; i < 30; i++) {
    for (const t of await page.locator('.toast, [data-testid=talk-notice]').allInnerTexts()) {
      seen.add(t);
    }
    seen.add(`ai-input:${await page.locator('[data-testid=ai-input]').count()} rail:${await page.locator('[data-testid=rail-agent]').count()}`);
    await page.waitForTimeout(100);
  }
  console.log('after stop:', [...seen]);
  const sent = await page.evaluate(() => (window as unknown as { __sent: { kind: string; text?: string }[] }).__sent.filter((m) => m.text));
  console.log('to host with text:', JSON.stringify(sent).slice(0, 400));
  await page.getByText('Voice note from the user').first().waitFor({ timeout: 8000 }).catch(async () => {
    await shot('talk-not-sent');
    console.log('TalkDone posted:', panel.talkSent.length, JSON.stringify(panel.talkSent).slice(0, 300));
    console.log('NOT SENT. toast/notice:', await page.locator('.toast, [data-testid=talk-notice]').allInnerTexts());
    throw new Error('message not sent');
  });
  await page.waitForTimeout(1500);
  await shot('talk-sent');
  writeFileSync(join(SHOTS, 'talk-timeline.json'), JSON.stringify({ timeline }, null, 1));
  console.log(JSON.stringify({ firstWordMs: timeline[0]?.ms, steps: timeline.length, last: timeline.at(-1)?.text }, null, 1));
}

await panel.close();
