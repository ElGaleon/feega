import { ItemKind, type Item } from './transcript';

const TURN_MAX_CHARS = 800;
const TOTAL_MAX_CHARS = 8000;
const ELLIPSIS = '…';

const clip = (text: string): string => (text.length > TURN_MAX_CHARS ? `${text.slice(0, TURN_MAX_CHARS)}${ELLIPSIS}` : text);

const lineOf = (item: Item): string | null => {
  if (item.kind === ItemKind.User) {
    return `User: ${clip(item.text)}`;
  }
  if (item.kind === ItemKind.Agent) {
    return `Assistant: ${clip(item.text)}`;
  }

  return null;
};

export function handoffPrompt(from: string, items: Item[]): string | null {
  const lines = items.flatMap((item) => lineOf(item) ?? []);
  const kept: string[] = [];
  let size = 0;
  for (const line of [...lines].reverse()) {
    if (size + line.length > TOTAL_MAX_CHARS) {
      break;
    }
    kept.unshift(line);
    size += line.length;
  }
  if (!kept.length) {
    return null;
  }

  return [`This chat continues a conversation held with ${from}. Earlier messages:`, ...kept].join('\n');
}
