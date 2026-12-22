import { describe, expect, it } from 'vitest';
// @ts-expect-error plain module of the launcher
import { hasProjectPlugin, withoutProjectPlugin } from '../../launcher/own-plugin.mjs';

const named = (name: string) => ({ name });

describe('withoutProjectPlugin', () => {
  it('drops the plugin the project installed so two bridges never run', async () => {
    const kept = await withoutProjectPlugin([named('feega-source-map'), named('react')]);

    expect(kept).toEqual([named('react')]);
  });

  it('reaches plugins nested in arrays and promises', async () => {
    const kept = await withoutProjectPlugin([[named('feega-source-map')], Promise.resolve([named('vue')]), false, null]);

    expect(kept).toEqual([named('vue')]);
  });

  it('keeps a project without plugins', async () => {
    expect(await withoutProjectPlugin(undefined)).toEqual([]);
  });
});

describe('hasProjectPlugin', () => {
  it('sees the plugin the project installed, however nested', async () => {
    expect(await hasProjectPlugin([[named('react')], Promise.resolve([named('feega-source-map')])])).toBe(true);
  });

  it('is false for a project that never installed it', async () => {
    expect(await hasProjectPlugin([named('react')])).toBe(false);
    expect(await hasProjectPlugin(undefined)).toBe(false);
  });
});
