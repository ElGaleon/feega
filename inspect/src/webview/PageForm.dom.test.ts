import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import PageForm from './PageForm.svelte';
import { FormKind, Patch, sectionsOf, type FormItem } from './page-form';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const item = (key: string, section: string): FormItem => ({ key, at: key, tag: 'p', section, label: key, kind: FormKind.Short, value: key, locked: false, patch: Patch.Text });

describe('the page form', () => {
  it('shows two sections that share a heading', () => {
    const sections = sectionsOf([item('a', 'Hero'), item('b', 'Pricing'), item('c', 'Hero')]);

    mounted = mount(PageForm, { target: document.body, props: { title: 'Home', sections, base: '', ready: true, uploads: false, onset: () => undefined, onsrc: () => undefined, onalt: () => undefined, onupload: () => undefined } });
    flushSync();

    expect([...document.querySelectorAll('[data-section]')].map((s) => s.getAttribute('data-section'))).toEqual(['Hero', 'Pricing', 'Hero']);
  });
});
