import { describe, expect, it } from 'vitest';
import { EventKind, ItemKind, ToolState, type Item } from '../transport/types';
import { applyEvent } from './thread';

const tool = (state: ToolState) => ({ id: 't1', title: 'Edit hero.tsx', state });

describe('applyEvent', () => {
  it('appends the user message', () => {
    const items = applyEvent([], { kind: EventKind.Said, text: 'cut the clicks' });
    expect(items).toEqual([{ kind: ItemKind.User, text: 'cut the clicks' }]);
  });

  it('grows the last agent message instead of adding a new one', () => {
    let items: Item[] = [];
    items = applyEvent(items, { kind: EventKind.Delta, text: 'Looking ' });
    items = applyEvent(items, { kind: EventKind.Delta, text: 'at it' });
    expect(items).toEqual([{ kind: ItemKind.Agent, text: 'Looking at it' }]);
  });

  it('starts a new agent message after a tool step', () => {
    let items: Item[] = [];
    items = applyEvent(items, { kind: EventKind.Delta, text: 'a' });
    items = applyEvent(items, { kind: EventKind.Tool, tool: tool(ToolState.Running) });
    items = applyEvent(items, { kind: EventKind.Delta, text: 'b' });
    expect(items.map((i) => i.kind)).toEqual([ItemKind.Agent, ItemKind.Tool, ItemKind.Agent]);
  });

  it('replaces a tool step by id when it finishes', () => {
    let items: Item[] = [];
    items = applyEvent(items, { kind: EventKind.Tool, tool: tool(ToolState.Running) });
    items = applyEvent(items, { kind: EventKind.Tool, tool: tool(ToolState.Done) });
    expect(items).toEqual([{ kind: ItemKind.Tool, tool: tool(ToolState.Done) }]);
  });

  it('keeps previews as cards', () => {
    const preview = { id: 'p1', title: 'Pricing', route: '/pricing', url: 'https://x.test/pricing' };
    const items = applyEvent([], { kind: EventKind.Preview, preview });
    expect(items).toEqual([{ kind: ItemKind.Preview, preview }]);
  });
});
