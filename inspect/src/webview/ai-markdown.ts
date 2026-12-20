const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const FENCE_OPEN = /^```/;
const MEDIA = /!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g;
const VIDEO_EXT = /\.(mp4|webm|mov|ogg)$/i;
const LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
const BULLET = /^\s*[-*+] (.*)$/;
const NUMBERED = /^\s*\d+[.)] (.*)$/;
const HEADING = /^(#{1,6}) (.*)$/;
const RULE = /^(-{3,}|\*{3,}|_{3,})$/;
const QUOTE = /^> ?(.*)$/;
const SEPARATOR_CELL = /^:?-+:?$/;
const HEADING_SHIFT = 2;
const MAX_HEADING = 6;
const CODE_SLOT = /\u0000(\d+)\u0000/g;

enum Align {
  Left = 'left',
  Center = 'center',
  Right = 'right'
}

const escaped = (text: string): string => text.replace(/[&<>"]/g, (c) => ESCAPES[c]);

const media = (_: string, alt: string, url: string): string => {
  const path = url.split(/[?#]/, 1)[0];
  if (VIDEO_EXT.test(path)) {
    return `<video src="${url}" controls playsinline preload="metadata" aria-label="${alt}"></video>`;
  }

  return `<img src="${url}" alt="${alt}" loading="lazy">`;
};

const inline = (text: string): string => {
  const codes: string[] = [];
  const spaced = escaped(text).replace(/`([^`]+)`/g, (_, code: string) => `\u0000${codes.push(`<code>${code}</code>`) - 1}\u0000`);

  return spaced
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(MEDIA, media)
    .replace(LINK, '<a href="$2" target="_blank" rel="noreferrer noopener">$1</a>')
    .replace(CODE_SLOT, (_, at: string) => codes[Number(at)]);
};

const cellsOf = (line: string): string[] => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

const isSeparator = (line: string | undefined): boolean => {
  if (line === undefined || !line.includes('-')) {
    return false;
  }
  const cells = cellsOf(line);

  return cells.every((cell) => SEPARATOR_CELL.test(cell));
};

const alignOf = (cell: string): Align => {
  if (cell.startsWith(':') && cell.endsWith(':')) {
    return Align.Center;
  }

  return cell.endsWith(':') ? Align.Right : Align.Left;
};

const startsTable = (lines: string[], at: number): boolean => lines[at].includes('|') && isSeparator(lines[at + 1]) && cellsOf(lines[at]).length === cellsOf(lines[at + 1]).length;

const cell = (tag: 'th' | 'td', text: string, align: Align): string => `<${tag}${align === Align.Left ? '' : ` style="text-align:${align}"`}>${inline(text)}</${tag}>`;

const table = (lines: string[]): string => {
  const [head, separator, ...rows] = lines;
  const aligns = cellsOf(separator).map(alignOf);
  const row = (tag: 'th' | 'td', line: string) => `<tr>${aligns.map((align, at) => cell(tag, cellsOf(line)[at] ?? '', align)).join('')}</tr>`;

  return `<div class="table-wrap"><table><thead>${row('th', head)}</thead><tbody>${rows.map((line) => row('td', line)).join('')}</tbody></table></div>`;
};

const code = (lines: string[]): string => `<div class="code"><button type="button" class="copy" data-copy>Copy</button><pre><code>${escaped(lines.join('\n'))}</code></pre></div>`;

const startsBlock = (lines: string[], at: number): boolean => {
  const line = lines[at];

  return !line.trim() || FENCE_OPEN.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line) || BULLET.test(line) || NUMBERED.test(line) || startsTable(lines, at);
};

const list = (lines: string[], at: number, pattern: RegExp, tag: 'ul' | 'ol'): [string, number] => {
  const items: string[] = [];
  let next = at;
  while (next < lines.length && pattern.test(lines[next])) {
    items.push(`<li>${inline(lines[next].match(pattern)![1])}</li>`);
    next++;
  }

  return [`<${tag}>${items.join('')}</${tag}>`, next];
};

const blocks = (lines: string[]): string => {
  const out: string[] = [];
  let at = 0;
  while (at < lines.length) {
    const line = lines[at];
    if (!line.trim()) {
      at++;
    } else if (FENCE_OPEN.test(line)) {
      const body: string[] = [];
      at++;
      while (at < lines.length && !FENCE_OPEN.test(lines[at])) {
        body.push(lines[at++]);
      }
      at++;
      out.push(code(body));
    } else if (HEADING.test(line)) {
      const [, marks, text] = line.match(HEADING)!;
      const level = Math.min(marks.length + HEADING_SHIFT, MAX_HEADING);
      out.push(`<h${level}>${inline(text)}</h${level}>`);
      at++;
    } else if (RULE.test(line)) {
      out.push('<hr>');
      at++;
    } else if (QUOTE.test(line)) {
      const quoted: string[] = [];
      while (at < lines.length && QUOTE.test(lines[at])) {
        quoted.push(lines[at++].match(QUOTE)![1]);
      }
      out.push(`<blockquote>${blocks(quoted)}</blockquote>`);
    } else if (BULLET.test(line)) {
      const [html, next] = list(lines, at, BULLET, 'ul');
      out.push(html);
      at = next;
    } else if (NUMBERED.test(line)) {
      const [html, next] = list(lines, at, NUMBERED, 'ol');
      out.push(html);
      at = next;
    } else if (startsTable(lines, at)) {
      const rows = [lines[at], lines[at + 1]];
      at += 2;
      while (at < lines.length && lines[at].includes('|') && lines[at].trim()) {
        rows.push(lines[at++]);
      }
      out.push(table(rows));
    } else {
      const paragraph = [line];
      at++;
      while (at < lines.length && !startsBlock(lines, at)) {
        paragraph.push(lines[at++]);
      }
      out.push(`<p>${paragraph.map(inline).join('<br>')}</p>`);
    }
  }

  return out.join('');
};

export const markdown = (text: string): string => blocks(text.split('\n'));
