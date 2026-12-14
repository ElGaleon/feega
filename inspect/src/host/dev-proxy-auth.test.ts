import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { cookieApp, listen, oauthApp, provider, SESSION } from '../../test/fixtures/auth-apps/apps';
import { OPEN_EXTERNAL } from '../messages';
import { devProxy } from './dev-proxy';
import { closeOauthReturn, oauthCallback, setReturnScheme } from './oauth-return';

const open: Array<{ close: () => void }> = [];

afterEach(() => {
  open.splice(0).forEach((s) => s.close());
  setReturnScheme('');
  return closeOauthReturn();
});

async function serve(server: Server): Promise<string> {
  open.push(server);
  return listen(server);
}

async function proxied(upstream: string) {
  const proxy = await devProxy(upstream, tmpdir(), undefined, { returnPort: 0 });
  open.push(proxy);
  return new URL(proxy.url).origin;
}

const noFollow = { redirect: 'manual' } as const;
const document = { accept: 'text/html', 'sec-fetch-dest': 'document' };

describe('devProxy with an app behind a login', () => {
  it('the editor callback is one fixed loopback address', () => {
    expect(oauthCallback('token-token-token')).toBe('http://127.0.0.1:52847/oauth/callback/token-token-token');
  });

  it('the session cookie is stored for the preview, not for the app host', async () => {
    const preview = await proxied(await serve(cookieApp()));

    const login = await fetch(`${preview}/login`, { ...noFollow, method: 'POST', headers: { origin: preview } });

    expect(login.status).toBe(302);
    expect(login.headers.get('set-cookie')).toBe(`${SESSION}=ok; Path=/; HttpOnly; SameSite=None; Secure`);
  });

  it('a redirect to the app origin stays in the preview', async () => {
    const preview = await proxied(await serve(cookieApp()));

    const home = await fetch(`${preview}/`, noFollow);

    expect(home.headers.get('location')).toBe(`${preview}/login`);
  });

  it('a form posted from the preview passes the app same-origin check', async () => {
    const preview = await proxied(await serve(cookieApp()));

    const login = await fetch(`${preview}/login`, { ...noFollow, method: 'POST', headers: { origin: preview, referer: `${preview}/login` } });

    expect(login.status).toBe(302);
  });

  it('logging out in the app expires the preview cookie', async () => {
    const preview = await proxied(await serve(cookieApp()));

    const logout = await fetch(`${preview}/logout`, { ...noFollow, method: 'POST', headers: { origin: preview, cookie: `${SESSION}=ok` } });

    expect(logout.headers.get('set-cookie')).toBe(`${SESSION}=; Path=/; Max-Age=0; SameSite=None; Secure`);
  });

  it('a redirect to a login provider leaves the provider return address untouched', async () => {
    const auth = await serve(provider());
    const app = await serve(oauthApp(auth));
    const preview = await proxied(app);

    const leave = await fetch(`${preview}/auth`, noFollow);

    expect(leave.headers.get('location')).toBe(`${auth}/authorize?redirect_uri=${encodeURIComponent(`${app}/callback`)}`);
  });

  it('a document redirect to a login provider stays in the preview', async () => {
    const preview = await proxied(await serve(remoteOAuth('https://provider.test')));

    const leave = await fetch(`${preview}/auth`, { ...noFollow, headers: { ...document, referer: `${preview}/login` } });
    const html = await leave.text();
    const opened = html.match(/postMessage\((\{.*?\})/)?.[1];

    const message = opened ? JSON.parse(opened) : null;
    const redirect = message ? new URL(message.url).searchParams.get('redirect_uri') : null;

    expect(leave.status).toBe(200);
    expect(leave.headers.get('location')).toBeNull();
    expect(message?.type).toBe(OPEN_EXTERNAL);
    expect(message?.url.startsWith('https://provider.test/authorize?')).toBe(true);
    expect(redirect && new URL(redirect).pathname.startsWith('/oauth/callback/')).toBe(true);
    expect(redirect && new URL(redirect).hostname).toBe('127.0.0.1');
    expect(html).toContain('href="/login"');
  });

  it('a document redirect back to the app stays inside the preview', async () => {
    const preview = await proxied(await serve(cookieApp()));

    const home = await fetch(`${preview}/`, { ...noFollow, headers: document });

    expect(home.status).toBe(302);
    expect(home.headers.get('location')).toBe(`${preview}/login`);
  });

  it('the provider return finishes in another browser and the preview keeps the session', async () => {
    const preview = await proxied(await serve(verifiedOAuth()));

    await fetch(`${preview}/auth`, { ...noFollow, headers: document });
    const callback = await fetch(`${preview}/callback?code=granted`);
    const home = await fetch(`${preview}/home`);

    expect(await callback.text()).toBe('session');
    expect(await home.text()).toContain('sid=ok');
  });

  it('the browser return signs the preview in and points back at the editor', async () => {
    setReturnScheme('cursor');
    const preview = await proxied(await serve(verifiedOAuth()));

    const leave = await fetch(`${preview}/auth`, { ...noFollow, headers: document });
    const opened = JSON.parse((await leave.text()).match(/postMessage\((\{.*?\})/)?.[1] ?? 'null');
    const redirect = new URL(opened.url).searchParams.get('redirect_uri') ?? '';
    const back = await fetch(`${redirect}?code=granted`);
    const next = await fetch(`${preview}/__feega/oauth-wait`);
    const home = await fetch(`${preview}${await next.text()}`);

    expect(back.status).toBe(200);
    expect(await back.text()).toContain('cursor://andreabuttarelli.feega/oauth');
    expect(next.status).toBe(200);
    expect(await home.text()).toContain('sid=ok');
  });
});

function remoteOAuth(providerUrl: string): Server {
  return createServer((req, res) => {
    const host = `http://${req.headers.host}`;
    if (new URL(req.url ?? '/', host).pathname === '/auth') {
      res.writeHead(302, { location: `${providerUrl}/authorize?redirect_uri=${encodeURIComponent(`${host}/callback`)}` }).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain' }).end('home');
  });
}

function verifiedOAuth(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
    if (url.pathname === '/auth') {
      res.writeHead(302, { location: `https://provider.test/authorize?redirect_uri=${encodeURIComponent(`http://${req.headers.host}/callback`)}`, 'set-cookie': 'verifier=secret; Path=/; HttpOnly' }).end();
      return;
    }
    if (url.pathname === '/callback') {
      const ok = (req.headers.cookie ?? '').includes('verifier=secret') && url.searchParams.get('code') === 'granted';
      res.writeHead(ok ? 200 : 401, { 'content-type': 'text/plain', ...(ok ? { 'set-cookie': 'sid=ok; Path=/' } : {}) }).end(ok ? 'session' : 'no');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain' }).end(req.headers.cookie ?? '');
  });
}
