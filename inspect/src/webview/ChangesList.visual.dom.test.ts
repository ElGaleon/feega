import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiffLineKind, GitState, GitHost, ReviewState, VerdictKind, type ChangeRow } from '../messages';
import ChangesList from './ChangesList.svelte';
import { git } from './git-state.svelte';
import { visual } from './visual-state.svelte';

vi.mock('./host', () => ({ toHost: () => undefined }));

const PX = 'iVBORw0KGgo=';

const row = (extra: Partial<ChangeRow> = {}): ChangeRow => ({
  id: 5,
  at: 'src/Hero.svelte:4:2',
  prop: 'padding',
  value: '32px',
  scope: '',
  files: ['src/Hero.svelte'],
  time: 0,
  summary: 'padding 12px → 32px',
  diffs: [{ path: 'src/Hero.svelte', added: 1, removed: 1, hunks: [{ lines: [{ kind: DiffLineKind.Removed, old: 4, now: null, text: 'padding: 12px;' }, { kind: DiffLineKind.Added, old: null, now: 4, text: 'padding: 32px;' }] }] }],
  ...extra
});

let mounted: ReturnType<typeof mount> | null = null;

beforeEach(() => {
  git.view = { state: GitState.Ready, branch: 'main', upstream: 'origin/main', remote: 'origin', ahead: 0, behind: 0, feega: [], others: [], message: '', open: false, host: GitHost.Other };
  visual.shots = {};
});

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const show = (changes: ChangeRow[]) => {
  const handlers = { onselect: vi.fn(), onopen: vi.fn(), ondiff: vi.fn(), onrevert: vi.fn(), onrevertall: vi.fn(), onscm: vi.fn(), onai: vi.fn(), onvisual: vi.fn(), onreview: vi.fn(), onfix: vi.fn() };
  mounted = mount(ChangesList, { target: document.body, props: { changes, ...handlers } });
  flushSync();

  return handlers;
};

const byId = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const click = (id: string) => (byId(id)!.click(), flushSync());

describe('the Visual toggle', () => {
  it('sits beside the code diff and asks the host for the pictures when opened', () => {
    const { onvisual } = show([row({ shots: true })]);

    expect(byId('change-visual-panel')).toBeNull();
    click('change-visual');

    expect(onvisual).toHaveBeenCalledWith(5);
    expect(byId('change-visual-panel')).not.toBeNull();
    expect(byId('change-visual')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes again on a second click', () => {
    show([row({ shots: true })]);

    click('change-visual');
    click('change-visual');

    expect(byId('change-visual-panel')).toBeNull();
  });

  it('shows before and after side by side plus the slider overlay', () => {
    visual.shots = { 5: { before: PX, after: PX } };
    show([row({ shots: true })]);

    click('change-visual');

    const images = [...document.querySelectorAll<HTMLImageElement>('[data-testid="visual-before"] img, [data-testid="visual-after"] img')];
    expect(images).toHaveLength(2);
    expect(images[0].src).toBe(`data:image/png;base64,${PX}`);
    expect(byId('visual-slider')).not.toBeNull();
    expect(byId('visual-overlay')).not.toBeNull();
  });

  it('moves the overlay edge with the slider', () => {
    visual.shots = { 5: { before: PX, after: PX } };
    show([row({ shots: true })]);
    click('change-visual');

    const slider = byId('visual-slider') as HTMLInputElement;
    slider.value = '20';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();

    expect(byId('visual-overlay')!.getAttribute('style')).toContain('20%');
  });

  it('says there is no preview, with no image, when the captures failed', () => {
    visual.shots = { 5: null };
    show([row()]);

    click('change-visual');

    expect(byId('no-preview')!.textContent).toContain('No preview');
    expect(document.querySelector('[data-testid="change-visual-panel"] img')).toBeNull();
    expect(byId('visual-slider')).toBeNull();
  });

  it('says no preview for the side that failed and shows the other', () => {
    visual.shots = { 5: { before: PX, after: null } };
    show([row({ shots: true })]);

    click('change-visual');

    expect(document.querySelectorAll('[data-testid="change-visual-panel"] img')).toHaveLength(1);
    expect(byId('visual-after')!.textContent).toContain('No preview');
    expect(byId('visual-slider')).toBeNull();
  });

  it('swaps a picture that fails to load for the no preview message', () => {
    visual.shots = { 5: { before: PX, after: PX } };
    show([row({ shots: true })]);
    click('change-visual');

    document.querySelector<HTMLImageElement>('[data-testid="visual-before"] img')!.dispatchEvent(new Event('error'));
    flushSync();

    expect(byId('visual-before')!.textContent).toContain('No preview');
    expect(byId('visual-slider')).toBeNull();
  });

  it('shows loading until the host answers', () => {
    show([row({ shots: true })]);

    click('change-visual');

    expect(byId('change-visual-panel')!.textContent).toContain('Loading');
  });

  it('strikes removed words in red and marks added words in green for a text edit', () => {
    visual.shots = { 5: null };
    show([row({ prop: 'text', value: 'Buy it now', text: { was: 'Buy now today', now: 'Buy it now' } })]);

    click('change-visual');

    const diff = byId('word-diff')!;
    expect([...diff.querySelectorAll('del')].map((n) => n.textContent)).toEqual(['today']);
    expect([...diff.querySelectorAll('ins')].map((n) => n.textContent)).toEqual(['it']);
    expect(diff.textContent).toContain('Buy');
  });

  it('has no word diff for a style edit', () => {
    visual.shots = { 5: null };
    show([row()]);

    click('change-visual');

    expect(byId('word-diff')).toBeNull();
  });
});

describe('the agent review button', () => {
  it('asks the agent to review that change', () => {
    const { onreview } = show([row()]);

    click('change-review');

    expect(onreview).toHaveBeenCalledWith(5);
    expect(byId('change-review')!.textContent).toBe('Ask agent to review');
  });

  it('shows the review as running and blocks a second click', () => {
    show([row({ review: { state: ReviewState.Running } })]);

    expect(byId('review-verdict')!.textContent).toContain('Reviewing');
    expect((byId('change-review') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows a good verdict', () => {
    show([row({ review: { state: ReviewState.Done, verdict: { kind: VerdictKind.Good } } })]);

    expect(byId('review-verdict')!.textContent).toContain('✓ Looks good');
    expect(byId('review-apply')).toBeNull();
    expect(byId('change-review')!.textContent).toBe('Review again');
  });

  it('shows an issue with its one-line reason and applies the suggestion through the fix flow', () => {
    const { onfix } = show([row({ review: { state: ReviewState.Done, verdict: { kind: VerdictKind.Issue, reason: 'Inline value beats the token', suggestion: 'Use var(--space-8)' } } })]);

    expect(byId('review-verdict')!.textContent).toContain('⚠ Inline value beats the token');
    click('review-apply');

    expect(onfix).toHaveBeenCalledWith(5);
  });

  it('offers no apply button when the issue has no suggestion', () => {
    show([row({ review: { state: ReviewState.Done, verdict: { kind: VerdictKind.Issue, reason: 'Breaks the footer' } } })]);

    expect(byId('review-apply')).toBeNull();
  });

  it('says so when the answer could not be read', () => {
    show([row({ review: { state: ReviewState.Done, verdict: { kind: VerdictKind.Unclear } } })]);

    expect(byId('review-verdict')!.textContent).toContain('Could not read the review');
  });

  it('shows why a review failed', () => {
    show([row({ review: { state: ReviewState.Failed, reason: 'start an agent first' } })]);

    expect(byId('review-verdict')!.textContent).toContain('⚠ start an agent first');
  });
});

describe('the picture scale', () => {
  const sizes: Record<string, [number, number]> = { before: [100, 50], after: [200, 100] };
  let width = 0;

  beforeEach(() => {
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get() { return sizes[(this as HTMLImageElement).alt.split(' ')[0]][0]; } });
    Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get() { return sizes[(this as HTMLImageElement).alt.split(' ')[0]][1]; } });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return width; } });
  });

  afterEach(() => {
    delete (HTMLImageElement.prototype as unknown as Record<string, unknown>).naturalWidth;
    delete (HTMLImageElement.prototype as unknown as Record<string, unknown>).naturalHeight;
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
  });

  const open = () => {
    visual.shots = { 5: { before: PX, after: PX } };
    show([row({ shots: true })]);
    click('change-visual');
    document.querySelectorAll('[data-testid=change-visual-panel] img').forEach((img) => img.dispatchEvent(new Event('load')));
    flushSync();
  };

  const widths = (selector: string) => [...document.querySelectorAll<HTMLImageElement>(`${selector} img`)].map((img) => img.style.width);

  it('keeps both pictures at their true relative size in one frame as large as the larger', () => {
    width = 0;
    open();

    const frame = byId('visual-frame')!;
    expect(frame.style.width).toBe('200px');
    expect(frame.style.height).toBe('100px');
    expect(widths('[data-testid=visual-frame]')).toEqual(['200px', '100px']);
  });

  it('shrinks both by the same factor when the pane is narrower', () => {
    width = 100;
    open();

    expect(byId('visual-frame')!.style.width).toBe('100px');
    expect(widths('[data-testid=visual-frame]')).toEqual(['100px', '50px']);
  });

  it('shows the side by side pictures at the same factor too', () => {
    width = 0;
    open();

    expect(widths('[data-testid=visual-before]')).toEqual(['100px']);
    expect(widths('[data-testid=visual-after]')).toEqual(['200px']);
  });
});
