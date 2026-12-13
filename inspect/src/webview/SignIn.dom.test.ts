import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Browser, Problem, type SignInView } from '../messages';
import { DialogKind } from './sign-in-view';
import SignInDialog from './SignInDialog.svelte';
import SignInMenu from './SignInMenu.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const ICONS = { [Browser.Chrome]: 'data:image/png;base64,CHROME', [Browser.Safari]: 'data:image/png;base64,SAFARI', [Browser.Firefox]: 'data:image/png;base64,FIREFOX' };

const view = (over: Partial<SignInView> = {}): SignInView => ({ installed: [Browser.Chrome, Browser.Safari], synced: null, chosen: null, asked: false, problem: null, tried: null, login: false, revision: 0, busy: null, defaultBrowser: null, icons: ICONS, ...over });

const handlers = () => ({ onsync: vi.fn(), onskip: vi.fn(), onforget: vi.fn(), onaccess: vi.fn() });

const q = (testid: string) => [...document.querySelectorAll<HTMLElement>(`[data-testid="${testid}"]`)];

function dialog(sign: SignInView, on = handlers(), kind = DialogKind.First) {
  mounted = mount(SignInDialog, { target: document.body, props: { sign, kind, ...on } });
  flushSync();

  return on;
}

function menu(sign: SignInView, on = handlers()) {
  mounted = mount(SignInMenu, { target: document.body, props: { sign, ...on } });
  flushSync();

  return on;
}

describe('the first-open dialog', () => {
  it('offers the installed browsers and Not now', () => {
    dialog(view({ installed: [Browser.Safari] }));

    expect(document.body.textContent).toContain('Use your browser sign-in?');
    expect(q('sign-in-choice').map((b) => b.dataset.browser)).toEqual([Browser.Safari]);
    expect(q('sign-in-skip')).toHaveLength(1);
  });

  it('draws each browser with its real icon', () => {
    dialog(view());

    expect(q('sign-in-choice').map((row) => row.querySelector('img')?.getAttribute('src'))).toEqual([ICONS[Browser.Chrome], ICONS[Browser.Safari]]);
  });

  it('tags only the system default browser', () => {
    dialog(view({ defaultBrowser: Browser.Safari }));

    expect(q('sign-in-default')).toHaveLength(1);
    expect(q('sign-in-default')[0].textContent).toBe('Default');
    expect(q('sign-in-choice')[1].contains(q('sign-in-default')[0])).toBe(true);
  });

  it('tags nothing when no browser is the default', () => {
    dialog(view());

    expect(q('sign-in-default')).toHaveLength(0);
  });

  it('keeps the Keychain advice in a footnote', () => {
    dialog(view());

    expect(q('sign-in-footnote')[0].textContent).toContain('Always Allow');
    expect(q('sign-in-footnote')[0].querySelector('svg')).not.toBeNull();
  });

  it('lists every detected browser as a button', () => {
    dialog(view({ installed: [Browser.Chrome, Browser.Safari, Browser.Firefox, Browser.Brave, Browser.Opera] }));

    expect(q('sign-in-choice').map((b) => b.dataset.browser)).toEqual([Browser.Chrome, Browser.Safari, Browser.Firefox, Browser.Brave, Browser.Opera]);
  });

  it('says the page asks to sign in when a login page opened it', () => {
    dialog(view({ login: true }));

    expect(q('sign-in-heading')[0].textContent).toBe('This page asks you to sign in');
  });

  it('tells where to sign in when the chosen browser has no session', () => {
    dialog(view({ chosen: Browser.Firefox, asked: true, problem: Problem.NoneForApp, tried: { browser: Browser.Firefox, origin: 'http://localhost:3000' } }), handlers(), DialogKind.Problem);

    expect(q('sign-in-heading')[0].textContent).toBe('Sign in to http://localhost:3000 in Firefox first');
  });

  it('tells to choose Always Allow in the Keychain prompt', () => {
    dialog(view());

    expect(document.body.textContent).toContain('Always Allow');
  });

  it('a choice syncs that browser and Not now skips', () => {
    const on = dialog(view());

    q('sign-in-choice')[0].click();
    q('sign-in-skip')[0].click();

    expect(on.onsync).toHaveBeenCalledWith(Browser.Chrome);
    expect(on.onskip).toHaveBeenCalled();
  });

  it('explains Full Disk Access and opens the settings pane', () => {
    const on = dialog(view({ problem: Problem.FullDiskAccess }));

    expect(q('sign-in-problem')[0].textContent).toContain('Full Disk Access');
    q('sign-in-access')[0].click();

    expect(on.onaccess).toHaveBeenCalled();
  });

  it('shows no settings button for other problems', () => {
    dialog(view({ problem: Problem.NoneForApp }));

    expect(q('sign-in-access')).toHaveLength(0);
  });
});

describe('the address bar lock', () => {
  const MANY = [Browser.Chrome, Browser.Safari, Browser.Firefox, Browser.Brave, Browser.Arc];

  it('draws one lock button and no per-browser icons', () => {
    menu(view({ installed: MANY }));

    expect(q('sign-in-lock')).toHaveLength(1);
    expect(q('sign-in-lock')[0].getAttribute('title')).toBe('Sign in from a browser');
    expect(q('sign-in-icon')).toHaveLength(0);
    expect(q('sign-in-more')).toHaveLength(0);
    expect(document.querySelectorAll('img')).toHaveLength(0);
  });

  it('hides the button when no browser is installed', () => {
    menu(view({ installed: [] }));

    expect(q('sign-in-lock')).toHaveLength(0);
  });

  it('opens a menu listing every browser with its icon and name', () => {
    menu(view({ installed: MANY, defaultBrowser: Browser.Chrome }));
    q('sign-in-lock')[0].click();
    flushSync();

    expect(q('sign-in-sync').map((b) => b.dataset.browser)).toEqual(MANY);
    expect(q('sign-in-sync')[0].querySelector('img')?.getAttribute('src')).toBe(ICONS[Browser.Chrome]);
    expect(q('sign-in-sync')[1].textContent).toContain('Safari');
    expect(q('sign-in-sync')[0].querySelector('[data-testid="sign-in-default"]')).not.toBeNull();
  });

  it('picking a browser sends the same sync as before', () => {
    const on = menu(view({ installed: MANY }));
    q('sign-in-lock')[0].click();
    flushSync();

    expect(q('sign-in-sync')[1].getAttribute('aria-label')).toBe('Sync sign-in from Safari');
    q('sign-in-sync')[4].click();

    expect(on.onsync).toHaveBeenCalledWith(Browser.Arc);
  });

  it('marks the synced browser and offers to stop using it', () => {
    const on = menu(view({ synced: Browser.Chrome }));

    expect(q('sign-in-lock')[0].dataset.synced).toBe('true');
    q('sign-in-lock')[0].click();
    flushSync();

    expect(q('sign-in-sync')[0].querySelector('[data-testid="sign-in-synced-check"]')).not.toBeNull();
    expect(q('sign-in-forget')[0].textContent).toBe('Stop using browser session');
    q('sign-in-forget')[0].click();

    expect(on.onforget).toHaveBeenCalled();
  });

  it('offers no stop entry before anything is synced', () => {
    menu(view());
    q('sign-in-lock')[0].click();
    flushSync();

    expect(q('sign-in-forget')).toHaveLength(0);
    expect(q('sign-in-lock')[0].dataset.synced).toBe('false');
  });
});
