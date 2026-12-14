export const NAME_MAX_CHARS = 24;

const ELLIPSIS = '…';

export function shortName(name: string, max: number = NAME_MAX_CHARS): string {
  if (name.length <= max) {
    return name;
  }

  const keep = max - ELLIPSIS.length;
  const head = Math.ceil(keep / 2);
  const tail = keep - head;

  return `${name.slice(0, head)}${ELLIPSIS}${name.slice(name.length - tail)}`;
}
