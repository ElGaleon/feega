import { describe, expect, it } from 'vitest';
import { framesBase } from './frame-site';

describe('the site the canvas frames are served from', () => {
  it('stays the preview address when the experiment is off', () => {
    expect(framesBase('http://127.0.0.1:5173/', { oopif: false, panelHost: '127.0.0.1' })).toBe('http://127.0.0.1:5173/');
  });

  it('uses localhost when the panel is on 127.0.0.1, so the frames get their own process', () => {
    expect(framesBase('http://127.0.0.1:5173/', { oopif: true, panelHost: '127.0.0.1' })).toBe('http://localhost:5173/');
  });

  it('uses 127.0.0.1 when the panel is on localhost', () => {
    expect(framesBase('http://localhost:5173/', { oopif: true, panelHost: 'localhost' })).toBe('http://127.0.0.1:5173/');
  });

  it('leaves a preview that is not a loopback address alone', () => {
    expect(framesBase('https://example.test/', { oopif: true, panelHost: '127.0.0.1' })).toBe('https://example.test/');
  });

  it('leaves the address alone when the panel is not on loopback, which is already another site', () => {
    expect(framesBase('http://127.0.0.1:5173/', { oopif: true, panelHost: 'vscode-webview.test' })).toBe('http://127.0.0.1:5173/');
  });
});
