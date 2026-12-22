import { mount, unmount, flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { DiffAction, Kind, type DiffRow } from '@feega/live-edit/import-kinds';
import { KeySource } from '../host/penpot/credentials';
import { EnvConsent, PenpotStep, type PenpotView } from '../host/penpot/penpot-view';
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
  const keys: [string, string][] = [];
  const reads: [string, EnvConsent | undefined][] = [];
  const applied: string[][] = [];
  const opened: string[] = [];
  const chosen: string[] = [];
  const onkey = (instance: string, key: string) => keys.push([instance, key]);
  const onread = (file: string, consent?: EnvConsent) => reads.push([file, consent]);
  const ontokens = () => chosen.push('tokens');
  const onboard = (board: string) => chosen.push(board);
  mounted = mount(PenpotImport, { target: document.body, props: { view, onkey, onread, ontokens, onboard, onapply: (rows: string[]) => applied.push(rows), onopen: (url: string) => opened.push(url), onclose: () => undefined } });
  flushSync();

  return { keys, reads, applied, opened, chosen };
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
  it('asks for the token first, in a hidden field, and says which instance gets it', () => {
    const { keys, opened } = show({ step: PenpotStep.Key, instance: INSTANCE });

    expect(one('file')).toBeNull();
    expect((one('key') as HTMLInputElement).type).toBe('password');
    expect((one('instance') as HTMLInputElement).value).toBe(INSTANCE);
    expect(document.body.textContent).toContain(`only to ${INSTANCE}`);
    click('visit');
    type('key', 'secret');
    click('save-key');

    expect(opened).toEqual([INSTANCE]);
    expect(keys).toEqual([[INSTANCE, 'secret']]);
  });

  it('starts at the token before the host answers', () => {
    show(null);

    expect(one('key')).not.toBeNull();
    expect(one('file')).toBeNull();
  });

  it('then sends the link, filled in from .env', () => {
    const { reads } = show({ step: PenpotStep.File, instance: INSTANCE, url: LINK, keyFrom: KeySource.Env });

    expect((one('file') as HTMLInputElement).value).toBe(LINK);
    expect(one('key-from').textContent).toContain('.env');
    click('read');

    expect(reads).toEqual([[LINK, undefined]]);
  });

  it('lets the user switch to another token from the link step', () => {
    const { keys } = show({ step: PenpotStep.File, instance: INSTANCE, keyFrom: KeySource.Env });

    click('other-key');
    type('instance', 'https://penpot.mine.test');
    type('key', 'mine');
    click('save-key');

    expect(keys).toEqual([['https://penpot.mine.test', 'mine']]);
  });

  it('asks before sending the .env token to another instance', () => {
    const { reads } = show({ step: PenpotStep.File, instance: INSTANCE, url: LINK, keyFrom: KeySource.Env, envFor: 'https://penpot.elsewhere.test' });

    expect(one('env-for').textContent).toContain('https://penpot.elsewhere.test');
    click('send-anyway');

    expect(reads).toEqual([[LINK, EnvConsent.Granted]]);
  });

  it('offers the tokens or a board, with the board of the link chosen', () => {
    const boards = [{ id: 'b1', name: 'Checkbox', page: 'Components' }, { id: 'b2', name: 'Card', page: 'Components' }];
    const { chosen } = show({ step: PenpotStep.Choose, instance: INSTANCE, boards, board: 'b2' });

    expect((one('board') as HTMLSelectElement).value).toBe('b2');
    click('insert');
    click('tokens');

    expect(chosen).toEqual(['b2']);
  });

  it('imports the tokens of the file', () => {
    const { chosen } = show({ step: PenpotStep.Choose, instance: INSTANCE, boards: [] });

    expect(one('board')).toBeNull();
    click('tokens');

    expect(chosen).toEqual(['tokens']);
  });

  it('says the board is in the page and what was left out', () => {
    show({ step: PenpotStep.Inserted, inserted: 'Checkbox', note: '1 left out' });

    expect(one('inserted').textContent).toContain('Checkbox');
    expect(one('board-note').textContent).toBe('1 left out');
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
