import { describe, expect, it } from 'vitest';
import { AGENCIES_EMAIL, AGENCIES_META, AGENCIES_PATH, AGENCIES_SOON, leadMailto } from './agencies';
import { SITE_PATHS } from '../paths';

describe('agencies page', () => {
  it('is in the sitemap', () => {
    expect(SITE_PATHS).toContain(AGENCIES_PATH);
  });

  it('keeps the description within search limits', () => {
    expect(AGENCIES_META.description.length).toBeLessThanOrEqual(200);
  });

  it('says client mode is not built yet', () => {
    expect(AGENCIES_SOON).toMatch(/coming soon/i);
  });

  it('builds a lead mailto with every field', () => {
    const url = leadMailto({ email: 'a@b.co', size: 'Just me', sites: '12' });
    const body = decodeURIComponent(url.split('body=')[1]);

    expect(url.startsWith(`mailto:${AGENCIES_EMAIL}?subject=`)).toBe(true);
    expect(body).toContain('a@b.co');
    expect(body).toContain('Just me');
    expect(body).toContain('12');
  });
});
