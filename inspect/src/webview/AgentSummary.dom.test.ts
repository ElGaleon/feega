import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import AgentSummary from './AgentSummary.svelte';
import { Period, type AgentRow } from './agent-summary';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

describe('agent summary', () => {
  it('renders duplicate suggestions with identical label, route, and null proposal without throwing each_key_duplicate', () => {
    const duplicate = { label: 'tight padding', route: '/pricing', at: null, proposal: null };
    const rows: AgentRow[] = [{ agent: 'claude', accepted: 0, discarded: 0, review: 0, suggestions: [duplicate, { ...duplicate }], recent: [] }];

    expect(() => {
      mounted = mount(AgentSummary, {
        target: document.body,
        props: { rows, period: Period.Today, now: Date.now(), onperiod: () => undefined, onopen: () => undefined }
      });
      flushSync();
    }).not.toThrow();

    const items = document.querySelectorAll('[data-testid="summary-item"]');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain('tight padding');
    expect(items[0]?.textContent).toContain('/pricing');
    expect(items[1]?.textContent).toContain('tight padding');
    expect(items[1]?.textContent).toContain('/pricing');
  });
});
