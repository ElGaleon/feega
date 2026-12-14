import { describe, expect, it } from 'vitest';
import { inPreview, providerReturn } from './preview-headers';

const origins = { app: new URL('http://localhost:3000'), preview: 'http://127.0.0.1:4100' };

describe('inPreview', () => {
  it('a provider callback to the app lands in the preview', () => {
    expect(inPreview('http://localhost:3000/callback?code=granted', origins)).toBe('http://127.0.0.1:4100/callback?code=granted');
  });

  it('every loopback name of the app port counts as the app', () => {
    expect(inPreview('http://127.0.0.1:3000/', origins)).toBe('http://127.0.0.1:4100/');
  });

  it('another port or host is not the app', () => {
    expect([inPreview('http://localhost:3001/', origins), inPreview('https://provider.dev/authorize', origins)]).toEqual([null, null]);
  });

  it('an app served without the proxy is left alone', () => {
    expect(inPreview('http://localhost:3000/', { app: new URL('http://localhost:3000'), preview: 'http://localhost:3000' })).toBeNull();
  });
});

describe('providerReturn', () => {
  it('sends the provider back to the preview, where the session cookie lives', () => {
    const location = 'https://project.supabase.co/auth/v1/authorize?provider=github&redirect_to=http%3A%2F%2Flocalhost%3A3000%2Fauth%2Fcallback';

    expect(providerReturn(location, origins)).toBe('https://project.supabase.co/auth/v1/authorize?provider=github&redirect_to=http%3A%2F%2F127.0.0.1%3A4100%2Fauth%2Fcallback');
  });
});
