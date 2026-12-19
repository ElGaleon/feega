import { describe, expect, it } from 'vitest';
import { LinkKind, classifyLink } from './link-guard.js';

const BASE = 'http://localhost:5173/home';

describe('classifyLink', () => {
  it('treats relative paths as internal', () => {
    expect(classifyLink('/about', BASE)).toEqual({
      kind: LinkKind.Internal,
      url: 'http://localhost:5173/about'
    });
  });

  it('treats hash and query links as internal', () => {
    expect(classifyLink('#section', BASE)).toEqual({
      kind: LinkKind.Internal,
      url: 'http://localhost:5173/home#section'
    });
    expect(classifyLink('?tab=settings', BASE)).toEqual({
      kind: LinkKind.Internal,
      url: 'http://localhost:5173/home?tab=settings'
    });
  });

  it('treats same-origin absolute URLs as internal', () => {
    expect(classifyLink('http://localhost:5173/pricing', BASE)).toEqual({
      kind: LinkKind.Internal,
      url: 'http://localhost:5173/pricing'
    });
  });

  it('treats allowed workspace origins as internal', () => {
    expect(
      classifyLink('http://localhost:4000/docs', BASE, ['http://localhost:4000'])
    ).toEqual({
      kind: LinkKind.Internal,
      url: 'http://localhost:4000/docs'
    });
  });

  it('treats different origins as external', () => {
    expect(classifyLink('https://example.com/path', BASE)).toEqual({
      kind: LinkKind.External,
      url: 'https://example.com/path'
    });
  });

  it('treats different ports as external when not allowed', () => {
    expect(classifyLink('http://localhost:9999/other', BASE)).toEqual({
      kind: LinkKind.External,
      url: 'http://localhost:9999/other'
    });
  });

  it('ignores non-http protocols', () => {
    expect(classifyLink('mailto:hi@example.com', BASE)).toEqual({
      kind: LinkKind.Ignore,
      url: null
    });
    expect(classifyLink('tel:+15551234', BASE)).toEqual({
      kind: LinkKind.Ignore,
      url: null
    });
    expect(classifyLink('javascript:void(0)', BASE)).toEqual({
      kind: LinkKind.Ignore,
      url: null
    });
  });

  it('ignores empty or missing href', () => {
    expect(classifyLink('', BASE)).toEqual({
      kind: LinkKind.Ignore,
      url: null
    });
    expect(classifyLink(null, BASE)).toEqual({
      kind: LinkKind.Ignore,
      url: null
    });
  });
});
