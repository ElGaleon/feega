import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 160;
const tag = (html: string, pattern: RegExp) => html.match(pattern)?.[1] ?? '';

export default {
  title: 'SEO pages',
  kind: 'table',
  query: async (ctx: { root: string }) => {
    const files = ['index.html', ...readdirSync(join(ctx.root, 'pages')).map((f) => `pages/${f}`)];
    return files.map((file) => {
      const html = readFileSync(join(ctx.root, file), 'utf8');
      const title = tag(html, /<title>(.*?)<\/title>/s);
      const description = tag(html, /<meta name="description" content="(.*?)"/s);
      const issues = [!title && 'no title', title.length > MAX_TITLE && 'title too long', !description && 'no description', description.length > MAX_DESCRIPTION && 'description too long'].filter(Boolean);
      return { page: `/${file}`, title, description_chars: description.length, status: issues.length ? issues.join(', ') : 'ok' };
    });
  }
};
