<script lang="ts">
  import AgentAvatar from './AgentAvatar.svelte';
  import { PeerKind, type PeerFrom } from '../host/ai/transcript';

  type Props = { from: PeerFrom; peer: PeerKind; text: string };

  const LABELS: Record<PeerKind, string> = { [PeerKind.Message]: 'From', [PeerKind.Reply]: 'Reply from' };
  const AVATAR_PX = 20;

  let { from, peer, text }: Props = $props();
</script>

<div class="peer" data-testid="ai-peer" data-peer={peer}>
  <div class="who">
    <AgentAvatar seed={from.slug} provider={from.provider} label={from.provider} size={AVATAR_PX} />
    <span class="label">{LABELS[peer]} {from.name}</span>
  </div>
  <p>{text}</p>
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
    padding: 6px 8px;
  }

  .who {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    opacity: 0.75;
  }

  p {
    margin: 0;
    white-space: pre-wrap;
  }
</style>
