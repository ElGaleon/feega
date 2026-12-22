import { describe, expect, it } from 'vitest';
import { NoChatsAction, noChats } from './no-chats';

describe('noChats', () => {
  it('connected: a button that starts a chat', () => {
    expect(noChats(true)).toEqual({ note: 'No chats yet. Start one here.', action: NoChatsAction.StartChat });
  });

  it('offline: a button that connects a computer', () => {
    expect(noChats(false).action).toBe(NoChatsAction.ConnectComputer);
  });
});
