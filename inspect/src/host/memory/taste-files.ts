import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { TASTE_FILE, tasteBlock, tasteLine, type TasteEntry } from '../../memory/taste-text';

export const FIRST_TASTE_NOTE = `Feega remembers what you pick, in ${TASTE_FILE}`;

const textOf = (root: string): Promise<string> => readFile(join(root, TASTE_FILE), 'utf8').catch(() => '');

export async function recordTaste(root: string, entry: TasteEntry): Promise<{ first: boolean }> {
  const before = await textOf(root);
  const file = join(root, TASTE_FILE);
  await mkdir(dirname(file), { recursive: true });
  await appendFile(file, `${before && !before.endsWith('\n') ? '\n' : ''}${tasteLine(entry)}\n`);

  return { first: before === '' };
}

export async function tasteFor(root: string): Promise<string | null> {
  return tasteBlock(await textOf(root));
}
