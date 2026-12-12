export enum ChatDetail {
  Conversation = 'conversation',
  Steps = 'steps',
  Full = 'full'
}

export enum ToolRows {
  Hidden,
  Row,
  Full
}

type DetailRules = { label: string; tools: ToolRows; thoughts: boolean; plans: boolean; peerOpen: boolean; activity: boolean; changes: boolean };

export const DETAIL_RULES: Record<ChatDetail, DetailRules> = {
  [ChatDetail.Conversation]: { label: 'Conversation', tools: ToolRows.Hidden, thoughts: false, plans: false, peerOpen: false, activity: true, changes: true },
  [ChatDetail.Steps]: { label: 'Steps', tools: ToolRows.Row, thoughts: false, plans: true, peerOpen: false, activity: false, changes: false },
  [ChatDetail.Full]: { label: 'Full', tools: ToolRows.Full, thoughts: true, plans: true, peerOpen: true, activity: false, changes: false }
};

export const DETAIL_DEFAULT = ChatDetail.Conversation;

export const detailOf = (value: unknown): ChatDetail => Object.values(ChatDetail).find((level) => level === value) ?? DETAIL_DEFAULT;
