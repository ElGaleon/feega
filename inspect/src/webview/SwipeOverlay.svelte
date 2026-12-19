<script lang="ts">
  import type { Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';

  type Props = { onclose: () => void; children: Snippet; summary: Snippet; flowsPanel?: Snippet };

  let { onclose, children, summary, flowsPanel }: Props = $props();

  function key(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onclose();
    }
  }
</script>

<svelte:window onkeydowncapture={key} />

<div class="scrim" role="presentation" onpointerdown={onclose}></div>
<section class="swipe" role="dialog" aria-label="Overview" data-testid="swipe-overlay">
  <header>
    <div class="title">
      <h2>Overview</h2>
      <span class="sub">Suggestions, flows, and agent activity</span>
    </div>
    <button type="button" class="close" aria-label="Close" data-testid="swipe-close" onclick={onclose}><X size={16} /></button>
  </header>
  <div class="body">
    <div class="stage">{@render children()}</div>
    <aside class="side">
      {#if flowsPanel}
        <div class="panel">{@render flowsPanel()}</div>
      {/if}
      <div class="panel">{@render summary()}</div>
    </aside>
  </div>
</section>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: color-mix(in srgb, #000 55%, transparent);
    animation: scrim-in 160ms ease-out;
  }

  @keyframes scrim-in {
    from {
      opacity: 0;
    }
  }

  .swipe {
    position: fixed;
    top: 50%;
    left: 50%;
    z-index: 61;
    display: flex;
    flex-direction: column;
    width: min(1160px, calc(100vw - 64px));
    height: min(840px, calc(100vh - 64px));
    overflow: hidden;
    transform: translate(-50%, -50%);
    border-radius: 16px;
    background: var(--ui-backdrop);
    box-shadow: 0 0 0 1px var(--ui-divider), 0 24px 64px rgb(0 0 0 / 0.45);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 24px 12px;
    border-bottom: 1px solid var(--ui-divider);
  }

  .title {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
  }

  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .sub {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .close {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-text-2);
    cursor: pointer;
  }

  .close:hover {
    background: var(--ui-input);
    color: var(--ui-text);
  }

  .body {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.85fr);
    gap: 20px;
    min-height: 0;
    padding: 16px 24px 24px;
    overflow: auto;
  }

  .stage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    --deck-stack-height: 480px;
  }

  .side {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  .panel {
    overflow: hidden;
    border: 1px solid var(--ui-divider);
    border-radius: 14px;
    background: var(--ui-panel);
  }

  @media (max-width: 820px) {
    .body {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
