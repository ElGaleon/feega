import { describe, expect, it } from 'vitest';
import { markdown } from './ai-markdown';

describe('the chat markdown', () => {
  it('escapes raw html so an agent cannot inject markup', () => {
    expect(markdown('<img src=x onerror=alert(1)>')).not.toContain('<img');
    expect(markdown('<script>x</script>')).toContain('&lt;script&gt;');
  });

  it('renders code fences without touching their content', () => {
    expect(markdown('```ts\nconst a = **1**;\n```')).toContain('<pre><code>const a = **1**;</code></pre>');
  });

  it('renders inline code, bold and italic', () => {
    expect(markdown('use `npm i` **now** and *later*')).toBe('<p>use <code>npm i</code> <strong>now</strong> and <em>later</em></p>');
  });

  it('links only http and https urls', () => {
    expect(markdown('[a](https://feega.app)')).toContain('<a href="https://feega.app"');
    expect(markdown('[a](javascript:alert(1))')).not.toContain('href');
  });

  it('renders lists and headings', () => {
    expect(markdown('# T\n- a\n- b')).toBe('<h3>T</h3><ul><li>a</li><li>b</li></ul>');
  });

  it('separates paragraphs on a blank line', () => {
    expect(markdown('a\n\nb')).toBe('<p>a</p><p>b</p>');
  });

  it('renders a GFM table with a header row and body rows', () => {
    const html = markdown('| Persona | Goal |\n| --- | --- |\n| Ana | Buy |\n| Bo | Browse |');

    expect(html).toContain('<table>');
    expect(html).toContain('<th>Persona</th>');
    expect(html.match(/<tr>/g)).toHaveLength(3);
    expect(html).toContain('<td>Bo</td>');
    expect(html).not.toContain('| ---');
  });

  it('keeps pipes inside a table cell escaped, never as html', () => {
    expect(markdown('| a |\n| - |\n| <b>x</b> |')).toContain('&lt;b&gt;x&lt;/b&gt;');
  });

  it('shows a table that is still streaming as plain text until the separator row arrives', () => {
    expect(markdown('| a | b |')).not.toContain('<table>');
    expect(markdown('| a | b |\n| ---')).not.toContain('<table>');
  });

  it('renders ordered lists, quotes and rules', () => {
    expect(markdown('1. one\n2. two')).toBe('<ol><li>one</li><li>two</li></ol>');
    expect(markdown('> quoted')).toBe('<blockquote><p>quoted</p></blockquote>');
    expect(markdown('a\n\n---\n\nb')).toBe('<p>a</p><hr><p>b</p>');
  });

  it('renders an unfinished code fence as code while it streams', () => {
    expect(markdown('```ts\nconst a = 1;')).toContain('<pre><code>const a = 1;</code></pre>');
  });

  it('gives every code block a copy button', () => {
    expect(markdown('```\nx\n```')).toContain('data-copy');
  });
});
