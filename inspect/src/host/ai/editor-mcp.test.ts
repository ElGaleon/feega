import { describe, expect, it } from 'vitest';
import { CHAT_VAR, PROJECT_VAR, editorMcp } from './editor-mcp';

describe('the editor tools an agent chat gets', () => {
  it('tell the tools which project and which chat they serve', () => {
    const spec = editorMcp('/ext/launcher', '/work/shop', 'chat-7');

    expect(spec.env).toMatchObject({ [PROJECT_VAR]: '/work/shop', [CHAT_VAR]: 'chat-7' });
  });
});
