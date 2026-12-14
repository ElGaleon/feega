import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Launch } from './launch';
import { FEEGA_SERVER_HEADER } from './feega-server';

export enum Verdict {
  Silent = 'silent',
  FeegaServer = 'feega-server',
  OtherProject = 'other-project',
  Refusing = 'refusing',
  Denied = 'denied',
  Ours = 'ours'
}

const TIMEOUT_MS = 2000;
const HTTP_OK = 200;
const HTTP_UNAUTHORIZED = 401;
const HTTP_ERROR = 400;
const PROOF_TIMEOUT_MS = 10000;
const VITE_CLIENT = '/@vite/client';
const NEXT_POWERED_BY = /next\.js/i;
const NEXT_ASSETS = /\/_next\/|__NEXT_DATA__|id="__next"/;
const HTML_TYPE = /text\/html/i;
const MANIFEST = 'package.json';

enum Body {
  Skip = 'skip',
  Read = 'read'
}

type Probe = { status: number; headers: Headers; body: string };

const probe = (url: string, body: Body = Body.Skip, timeoutMs = TIMEOUT_MS): Promise<Probe | null> =>
  fetch(url, { signal: AbortSignal.timeout(timeoutMs) }).then(
    async (reply) => {
      if (body === Body.Skip) {
        reply.body?.cancel();
        return { status: reply.status, headers: reply.headers, body: '' };
      }
      return { status: reply.status, headers: reply.headers, body: await reply.text().catch(() => '') };
    },
    () => null
  );

type Subject = { origin: string; appRoot: string; command: string };
type Proof = (subject: Subject) => Promise<boolean>;

type Denial = { process: string; pattern: RegExp };

const DENIED_PROCESSES: Denial[] = [
  { process: 'Claude Code', pattern: /(^|[\s/])claude(\s|$)|claude-code|@anthropic-ai|Claude\.app|Claude Helper/i },
  { process: 'Feega', pattern: /(^|[\s/])feega(\s|$)|feega-(mcp|bridge|proxy|server)|dist\/(cli|extension)\.cjs|andreabuttarelli\.feega/i },
  { process: 'MCP server', pattern: /(^|[\s/@-])mcp([\s/.-]|$)|modelcontextprotocol/i },
  { process: 'VS Code or Electron', pattern: /Code Helper|Visual Studio Code|Cursor Helper|Electron( Helper|\.app)|vscode-server|--type=(utility|renderer|gpu)|extensionHost/i },
  { process: 'language server', pattern: /tsserver|language-?server|volar|-lsp(\s|$)|--stdio/i },
  { process: 'test runner', pattern: /node_modules\/(\.bin\/)?(vitest|jest|playwright|cypress|storybook)|(^|[\s/])(vitest|jest|playwright|cypress|storybook)(\s|$)/i },
  { process: 'database', pattern: /(^|[\s/])(postgres|redis-server|mysqld|mongod|pglite-server)(\s|$)/i }
];

export const deniedAs = (command: string, appRoot: string): string | null => {
  const own = command.split(appRoot).join('');
  return DENIED_PROCESSES.find((d) => d.pattern.test(own))?.process ?? null;
};

const KNOWN_DEV_BINS = ['nuxt', 'nuxi', 'astro', 'gatsby', 'ng', 'react-scripts', 'vite', 'next', 'remix', 'remix-serve', 'webpack-dev-server', 'webpack', 'parcel', 'svelte-kit', 'vue-cli-service', 'quasar', 'ember', 'docusaurus', 'eleventy', 'rsbuild', 'rspack', 'solid-start', 'vinxi', 'expo'];
const LAUNCHERS = new Set(['cross-env', 'npx', 'bunx', 'node', 'bun', 'tsx', 'ts-node', 'deno', 'run', 'env']);
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const SEGMENT_BREAK = /&&|\|\||;|\|/;

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function devScriptNeedle(appRoot: string): string | null {
  try {
    const manifest = JSON.parse(readFileSync(join(appRoot, MANIFEST), 'utf8')) as { scripts?: Record<string, string> };
    const first = (manifest.scripts?.dev ?? '').split(SEGMENT_BREAK)[0].trim().split(/\s+/);
    return first.find((word) => word && !ASSIGNMENT.test(word) && !LAUNCHERS.has(word)) ?? null;
  } catch {
    return null;
  }
}

function runsDevCommand(command: string, appRoot: string): boolean {
  const bins = KNOWN_DEV_BINS.map((bin) => new RegExp(`node_modules/(\\.bin/)?${escaped(bin)}(/|\\s|$)`));
  if (bins.some((bin) => bin.test(command))) {
    return true;
  }
  const needle = devScriptNeedle(appRoot);
  return needle !== null && new RegExp(`(^|[\\s/])${escaped(needle)}(\\s|$)`).test(command);
}

const servesHtml = async (origin: string): Promise<boolean> => {
  const page = await probe(`${origin}/`, Body.Skip, PROOF_TIMEOUT_MS);
  return page !== null && page.status < HTTP_ERROR && HTML_TYPE.test(page.headers.get('content-type') ?? '');
};

const nextServesPages: Proof = async ({ origin }) => {
  const page = await probe(`${origin}/`, Body.Read, PROOF_TIMEOUT_MS);
  if (!page) {
    return false;
  }
  return NEXT_POWERED_BY.test(page.headers.get('x-powered-by') ?? '') || NEXT_ASSETS.test(page.body);
};

const scriptRunsProject: Proof = async ({ origin, appRoot, command }) => runsDevCommand(command, appRoot) && (await servesHtml(origin));

const viteServesProject: Proof = async ({ origin, appRoot }) => {
  const client = await probe(`${origin}${VITE_CLIENT}`);
  if (client?.status !== HTTP_OK) {
    return false;
  }
  const file = `${origin}/@fs/${appRoot.replace(/\\/g, '/').replace(/^\//, '')}/package.json`;
  return (await probe(file))?.status === HTTP_OK;
};

const PROOF: Record<Launch, Proof> = {
  [Launch.Vite]: viteServesProject,
  [Launch.Next]: nextServesPages,
  [Launch.Script]: scriptRunsProject,
  [Launch.Command]: async () => false
};

export async function verdictOf(url: string, appRoot: string, launch: Launch, command: string): Promise<Verdict> {
  if (deniedAs(command, appRoot)) {
    return Verdict.Denied;
  }
  const answer = await probe(url);
  if (!answer) {
    return Verdict.Silent;
  }
  if (answer.headers.has(FEEGA_SERVER_HEADER)) {
    return Verdict.FeegaServer;
  }
  if (answer.status === HTTP_UNAUTHORIZED) {
    return Verdict.Refusing;
  }
  return (await PROOF[launch]({ origin: new URL(url).origin, appRoot, command })) ? Verdict.Ours : Verdict.OtherProject;
}
