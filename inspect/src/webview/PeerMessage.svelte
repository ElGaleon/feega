<script lang="ts">
  import AgentAvatar from './AgentAvatar.svelte';
  import { PeerKind, type PeerFrom } from '../host/ai/transcript';

  import ChevronRight from '@lucide/svelte/icons/chevron-right';

  type Props = { from: PeerFrom; peer: PeerKind; text: string; open?: boolean };

  const VERBS: Record<PeerKind, string> = { [PeerKind.Message]: 'sent a message', [PeerKind.Reply]: 'replied' };
  const AVATAR_PX = 20;

  let { from, peer, text, open: opened = true }: Props = $props();

  let open = $state(true);

  $effect(() => {
    open = opened;
  });
</script>

<div class="peer" data-testid="ai-peer" data-peer={peer}>
  <button type="button" class="who" data-testid="ai-peer-toggle" aria-expanded={open} onclick={() => (open = !open)}>
    <AgentAvatar seed={from.slug} provider={from.provider} label={from.provider} size={AVATAR_PX} />
    <span class="label">{from.name} {VERBS[peer]}</span>
    <span class="caret" class:open><ChevronRight size={12} /></span>
  </button>
  {#if open}<p>{text}</p>{/if}
</div>

<style>
  .peer {
    align-self: flex-start;
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: 90%;
    border: 1px solid var(--ui-border, rgba(127, 127, 127, 0.3));
    border-radius: var(--ui-radius-md);
    padding: 8px 10px;
  }

  .who {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 11px;
    cursor: pointer;
    opacity: 0.75;
  }

  .caret {
    display: inline-flex;
    transition: transform 0.15s;
  }

  .caret.open {
    transform: rotate(90deg);
  }

  p {
    margin: 0;
    font-size: var(--chat-message, 16px);
    font-size: max(var(--chat-message, 16px), var(--vscode-editor-font-size, var(--chat-message, 16px)));
    line-height: var(--chat-leading, 1.65);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
</style>
