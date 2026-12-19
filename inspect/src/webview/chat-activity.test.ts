import { describe, expect, it } from 'vitest';
import { activityOf } from './chat-activity';
import { ToolStatus } from '../host/ai/agent-session';
import { ItemKind } from '../host/ai/transcript';

describe('activityOf', () => {
  it('shows Compacting conversation while a compact tool is running', () => {
    const label = activityOf([
      { kind: ItemKind.User, text: 'Continue', context: null },
      { kind: ItemKind.Tool, tool: { id: 'compact-1', title: 'Compacting conversation', kind: 'compact', status: ToolStatus.Running, diffs: [] } }
    ]);

    expect(label).toBe('Compacting conversation…');
  });

  it('falls back to Working once the compact tool is done', () => {
    const label = activityOf([
      { kind: ItemKind.User, text: 'Continue', context: null },
      { kind: ItemKind.Tool, tool: { id: 'compact-1', title: 'Compacting conversation', kind: 'compact', status: ToolStatus.Done, diffs: [] } }
    ]);

    expect(label).toBe('Working…');
  });
});
