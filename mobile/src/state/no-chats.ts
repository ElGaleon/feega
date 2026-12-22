export enum NoChatsAction {
  StartChat = 'start-chat',
  ConnectComputer = 'connect-computer'
}

export type NoChats = { note: string; action: NoChatsAction };

export const noChats = (connected: boolean): NoChats =>
  connected
    ? { note: 'No chats yet. Start one here.', action: NoChatsAction.StartChat }
    : { note: "No computer connected yet. Your agents' chats show up here.", action: NoChatsAction.ConnectComputer };
