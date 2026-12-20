import { AiState } from '../../../../../../inspect/src/messages';
import { ItemKind } from '../../../../../../inspect/src/host/ai/transcript';
import { ToolStatus } from '../../../../../../inspect/src/host/ai/agent-session';
import { RunStatus } from '../../../../../../inspect/src/host/agent-runs/run-view';
import { ChatDetail } from '../../../../../../inspect/src/chat-detail';
import { ai, chatState, type ChatState } from '../../../../../../inspect/src/webview/ai-state.svelte';
import { chatDetail } from '../../../../../../inspect/src/webview/chat-detail.svelte';

export enum Scene {
  Edit = 'edit',
  Attach = 'attach',
  Background = 'background'
}

const RUN_CHAT = 'background-run';
const CTA_BEFORE = ['.cta {', '  border-radius: 6px;', '}'].join('\n');
const CTA_AFTER = ['.cta {', '  border-radius: 999px;', '}'].join('\n');

const tool = (id: string, title: string, status: ToolStatus, diffs: { path: string; before: string | null; after: string }[] = []) => ({
  kind: ItemKind.Tool as const,
  tool: { id, title, kind: diffs.length ? 'edit' : 'read', status, diffs }
});

const run = {
  id: 'a1b2c3d4',
  chat: RUN_CHAT,
  agent: 'Claude',
  branch: 'feega/pricing-grid',
  prompt: 'build the pricing grid',
  status: RunStatus.Working,
  summary: '',
  plan: [],
  files: [],
  conflicts: [],
  note: null,
  pr: null
};

const scenes: Record<Scene, (store: ChatState) => void> = {
  [Scene.Edit]: (store) => {
    store.items = [
      { kind: ItemKind.User, text: 'make the hero cta match the pricing button', context: null },
      tool('read-hero', 'Read Hero.svelte', ToolStatus.Done),
      tool('read-pricing', 'Read Pricing.svelte', ToolStatus.Done),
      tool('edit-hero', 'Edit Hero.svelte', ToolStatus.Done, [{ path: 'src/lib/Hero.svelte', before: CTA_BEFORE, after: CTA_AFTER }]),
      { kind: ItemKind.Agent, text: 'The hero button is now a pill, like the one on pricing.' }
    ];
  },
  [Scene.Attach]: (store) => {
    store.images = true;
    store.draft = 'Match the pricing button on the hero';
  },
  [Scene.Background]: (store) => {
    store.chat = RUN_CHAT;
    store.state = AiState.Busy;
    store.items = [
      { kind: ItemKind.User, text: 'build the pricing grid', context: null },
      tool('read-tokens', 'Read tokens.css', ToolStatus.Done),
      tool('read-plans', 'Read plans.ts', ToolStatus.Done),
      tool('edit-grid', 'Edit Pricing.svelte', ToolStatus.Running)
    ];
    ai.runs = [run];
  }
};

export function demoChat(scene: Scene): ChatState {
  const store = chatState();

  ai.agents = [{ id: 'claude', label: 'Claude', installed: true, install: '', adapter: true }] as typeof ai.agents;
  ai.listed = true;
  chatDetail.level = ChatDetail.Full;

  store.agent = 'claude';
  store.state = AiState.Ready;
  scenes[scene](store);

  return store;
}
