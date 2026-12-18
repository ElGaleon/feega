import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Fetched, VoiceModel } from './voice-setup';

const WHISPER_CPP_REVISION = '5359861c739e955e79d9a303bcbc70fb988958b1';

export const VOICE_MODEL: VoiceModel = {
  url: `https://huggingface.co/ggerganov/whisper.cpp/resolve/${WHISPER_CPP_REVISION}/ggml-small.bin`,
  file: 'ggml-small.bin',
  bytes: 487601967,
  sha256: '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b'
};

export async function fetchTo(url: string, to: string, onBytes: (received: number) => void): Promise<Fetched> {
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`download answered ${response.status}`);
  }
  await mkdir(dirname(to), { recursive: true });
  const hash = createHash('sha256');
  let bytes = 0;
  const counted = Readable.fromWeb(response.body as never).on('data', (chunk: Buffer) => {
    hash.update(chunk);
    bytes += chunk.length;
    onBytes(bytes);
  });
  await pipeline(counted, createWriteStream(to));

  return { bytes, sha256: hash.digest('hex') };
}

export const place = (from: string, to: string) => rename(from, to);
