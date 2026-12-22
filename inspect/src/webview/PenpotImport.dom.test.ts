import { mount, unmount, flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { DiffAction, Kind, type DiffRow } from '@feega/live-edit/import-kinds';
import { PenpotStep, type PenpotView } from '../host/penpot/penpot-view';
import PenpotImport from './PenpotImport.svelte';

const INSTANCE = 'https://penpot.acme.test';
const LINK = `${INSTANCE}/workspace?file-id=x`;
const row = (name: string, action: DiffAction, mode?: string): DiffRow => ({ name, kind: Kind.Color, mode, figma: '#ff0000', code: null, action });

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  if (mounted) {
    unmount(mounted);
  }
  mounted = null;
  document.body.innerHTML = '';
});

function show(view: PenpotView | null) {
  const reads: [string, string | undefined][] = [];
  const applied: string[][] = [];
  const opened: string[] = [];
  mounted = mount(PenpotImport, { target: document.body, props: { view, onread: (file: string, key?: string) => reads.push([file, key]), onapply: (keys: string[]) => applied.push(keys), onopen: (url: string) => opened.push(url), onclose: () => undefined } });
  flushSync();

  return { reads, applied, opened };
}

const one = (id: string) => document.querySelector<HTMLElement>(`[data-testid="penpot-${id}"]`)!;

function type(id: string, text: string) {
  const input = one(id) as HTMLInputElement;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  flushSync();
}

function click(id: string) {
  one(id).click();
  flushSync();
}

describe('Penpot import dialog', () => {
  it('sends the link first, without asking for a token', () => {
    const { reads } = show(null);

    expect(one('key')).toBeNull();
    type('file', LINK);
    click('read');

    expect(reads).toEqual([[LINK, undefined]]);
  });

  it('asks for the token in a hidden field and says which instance gets it', () => {
    const { reads, opened } = show({ step: PenpotStep.Key, instance: INSTANCE });

    expect((one('key') as HTMLInputElement).type).toBe('password');
    expect(document.body.textContent).toContain(`only to ${INSTANCE}`);
    click('visit');
    type('file', LINK);
    type('key', 'secret');
    click('read');

    expect(opened).toEqual([INSTANCE]);
    expect(reads).toEqual([[LINK, 'secret']]);
  });

  it('applies the selected rows, modes included', () => {
    const { applied } = show({ step: PenpotStep.Diff, rows: [row('--color-a', DiffAction.Update), row('--color-a', DiffAction.Update, 'Dark'), row('--color-b', DiffAction.Skip)], note: '1 left out' });

    expect(one('diff').textContent).toContain('Penpot');
    expect(one('note').textContent).toBe('1 left out');
    click('apply');

    expect(applied).toEqual([['--color-a|', '--color-a|Dark']]);
  });

  it('shows what went wrong next to the link', () => {
    show({ step: PenpotStep.File, error: 'Penpot could not be reached.' });

    expect(one('error').textContent).toBe('Penpot could not be reached.');
    expect(one('file')).not.toBeNull();
  });
});
