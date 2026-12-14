import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FeegaServer, feegaHeaders } from './feega-server';
import { isLoopback } from './external-origins';

export const OAUTH_RETURN_PORT = 52847;
export const OAUTH_RETURN_ORIGIN = `http://127.0.0.1:${OAUTH_RETURN_PORT}`;
export const EDITOR_OAUTH_PATH = '/oauth';

const CALLBACK_PREFIX = '/oauth/callback/';
const HEALTH_PATH = '/oauth/health';
const EXTENSION_ID = 'andreabuttarelli.feega';
const HOST = '127.0.0.1';
const TOKEN = /^[A-Za-z0-9_-]{16,}$/;
const SCHEME = /^[a-z][a-z0-9-]*$/;
const HTTP_OK = 200;
const HTTP_BAD = 400;
const HTTP_NOT_FOUND = 404;

export type Handoff = { preview: string; callback: string; scheme: string };

type Bound = { server: Server; port: number };

const handoffs = new Map<string, Handoff>();
const DIR = join(tmpdir(), 'feega-oauth-return');

let bound: Bound | null = null;
let scheme = '';

export function setReturnScheme(value: string) {
  scheme = value;
}

export function oauthCallback(token: string, port = OAUTH_RETURN_PORT): string {
  return `http://${HOST}:${port}${CALLBACK_PREFIX}${token}`;
}

export async function closeOauthReturn(): Promise<void> {
  const server = bound?.server;
  bound = null;
  if (!server) {
    return;
  }
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

function loopbackPreview(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);

  return url.protocol === 'http:' && isLoopback(url.hostname);
}

function fileOf(token: string): string | null {
  if (!TOKEN.test(token)) {
    return null;
  }

  return join(DIR, token);
}

export async function saveHandoff(token: string, handoff: Handoff): Promise<void> {
  handoffs.set(token, handoff);
  const file = fileOf(token);
  if (!file) {
    return;
  }
  await mkdir(DIR, { recursive: true });
  await writeFile(file, JSON.stringify(handoff));
}

async function handoffOf(token: string): Promise<Handoff | null> {
  const held = handoffs.get(token) ?? null;
  if (held) {
    handoffs.delete(token);
  }
  const file = fileOf(token);
  if (!file) {
    return held;
  }
  const raw = await readFile(file, 'utf8').catch(() => '');
  await rm(file, { force: true });
  if (held) {
    return held;
  }
  try {
    const parsed = JSON.parse(raw) as Handoff;

    return parsed && loopbackPreview(parsed.preview) && parsed.callback.startsWith('/') ? parsed : null;
  } catch {
    return null;
  }
}

function editorLink(value: string): string | null {
  if (!SCHEME.test(value)) {
    return null;
  }

  return `${value}://${EXTENSION_ID}${EDITOR_OAUTH_PATH}`;
}

function page(title: string, message: string, link: string | null): string {
  const jump = link ? `<script>location.replace(${JSON.stringify(link)})</script><p><a href="${link}">Back to the editor</a></p>` : '';

  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><body style="font-family:system-ui,sans-serif;background:#f4f1ea;color:#1c1915;display:grid;place-items:center;min-height:100vh;margin:0"><main style="max-width:28rem;padding:2rem"><h1>${title}</h1><p>${message}</p>${jump}</main></body></html>`;
}

const replyHtml = (res: ServerResponse, status: number, html: string) => {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', ...feegaHeaders(FeegaServer.Proxy) }).end(html);
};

async function finish(handoff: Handoff, code: string): Promise<boolean> {
  const target = new URL(handoff.callback, handoff.preview);
  target.searchParams.set('code', code);
  const response = await fetch(target, { redirect: 'manual', headers: { accept: 'text/html', 'sec-fetch-dest': 'document' } });
  await response.arrayBuffer().catch(() => undefined);

  return response.status >= 200 && response.status < 400;
}

async function onRequest(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', `http://${HOST}`);
  if (url.pathname === HEALTH_PATH) {
    res.writeHead(HTTP_OK, feegaHeaders(FeegaServer.Proxy)).end('ok');
    return;
  }
  if (!url.pathname.startsWith(CALLBACK_PREFIX)) {
    res.writeHead(HTTP_NOT_FOUND).end();
    return;
  }
  const handoff = await handoffOf(decodeURIComponent(url.pathname.slice(CALLBACK_PREFIX.length)));
  const code = url.searchParams.get('code');
  if (!handoff || !code) {
    replyHtml(res, HTTP_BAD, page('Sign-in failed', 'Close this tab and start the sign-in again.', null));
    return;
  }
  const ok = await finish(handoff, code).catch(() => false);
  if (!ok) {
    replyHtml(res, HTTP_BAD, page('Sign-in failed', 'Close this tab and start the sign-in again.', null));
    return;
  }
  replyHtml(res, HTTP_OK, page('Signed in', 'You can close this tab.', editorLink(handoff.scheme)));
}

function listen(port: number): Promise<Bound> {
  const server = createServer((req, res) => void onRequest(req, res).catch(() => res.writeHead(500).end()));

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => {
      server.unref();
      resolve({ server, port: (server.address() as { port: number }).port });
    });
  });
}

async function siblingOwns(port: number): Promise<boolean> {
  try {
    const response = await fetch(`http://${HOST}:${port}${HEALTH_PATH}`);

    return response.headers.get('x-feega-server') === FeegaServer.Proxy;
  } catch {
    return false;
  }
}

export async function ensureOauthReturn(port = OAUTH_RETURN_PORT): Promise<number> {
  if (bound) {
    return bound.port;
  }
  try {
    bound = await listen(port);

    return bound.port;
  } catch (error) {
    const inUse = (error as NodeJS.ErrnoException).code === 'EADDRINUSE';
    if (inUse && port !== 0 && (await siblingOwns(port))) {
      return port;
    }
    throw error;
  }
}

export async function beginReturn(handoff: Omit<Handoff, 'scheme'>, port?: number): Promise<string> {
  const boundPort = await ensureOauthReturn(port ?? OAUTH_RETURN_PORT);
  const token = randomBytes(16).toString('base64url');
  await saveHandoff(token, { ...handoff, scheme });

  return oauthCallback(token, boundPort);
}
