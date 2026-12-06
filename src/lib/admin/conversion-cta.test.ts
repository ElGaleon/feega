import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ANY_CLICK_FILTER, CLICK_SOURCES, CTA_TABLE, Cta, CtaReach, DIRECT_CLICK_FILTER, ctaOf } from './conversion-cta';

const LANDING_EVENTS = readFileSync('landing/src/lib/site/analytics/events.ts', 'utf8');

const declares = (event: string, prop: string) => new RegExp(`${event}: \\[[^\\]]*'${prop}'`).test(LANDING_EVENTS);

describe('CTA table', () => {
  it('maps a desktop file to the desktop CTA', () => {
    expect(['dmg_apple_silicon', 'dmg_intel', 'windows_exe', 'linux_appimage'].map((target) => ctaOf('download_click', target))).toEqual(Array(4).fill(Cta.Desktop));
  });

  it('maps the npx command from the download button and from the copy button to one CTA', () => {
    expect([ctaOf('download_click', 'npx feega'), ctaOf('install_copy', 'npx feega')]).toEqual([Cta.Npx, Cta.Npx]);
  });

  it('maps each editor to its own CTA', () => {
    expect(['vs code', 'cursor', 'windsurf', 'vscodium / open vsx'].map((target) => ctaOf('download_click', target))).toEqual([Cta.VsCode, Cta.Cursor, Cta.Windsurf, Cta.OpenVsx]);
  });

  it('maps the link to the download page as an intermediate step', () => {
    expect(ctaOf('download_click', 'download_page')).toBe(Cta.DownloadPage);
    expect(CTA_TABLE.find((row) => row.id === Cta.DownloadPage)?.reach).toBe(CtaReach.Intermediate);
  });

  it('does not know a target nobody declared', () => {
    expect(ctaOf('download_click', 'brand_new_target')).toBeNull();
    expect(ctaOf('github_click', 'header')).toBeNull();
  });

  it('lists the CTAs the landing does not track yet', () => {
    expect(CTA_TABLE.filter((row) => row.reach === CtaReach.NotTracked).map((row) => row.id)).toEqual([Cta.ClaudePlugin, Cta.SignUp]);
  });

  it('only names events and properties the landing sends', () => {
    for (const source of CLICK_SOURCES) {
      expect(declares(source.event, source.prop)).toBe(true);
    }
  });

  it('asks Vercel for every click source', () => {
    expect(ANY_CLICK_FILTER).toBe("eventName in ('download_click','install_copy')");
  });

  it('asks Vercel for clicks that leave out the link to the download page', () => {
    expect(DIRECT_CLICK_FILTER).toBe("(eventName eq 'download_click' and eventData/target ne 'download_page') or eventName eq 'install_copy'");
  });
});
