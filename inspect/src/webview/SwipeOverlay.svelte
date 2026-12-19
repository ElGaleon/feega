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
    background: rgb(0 0 0 / 0.42);
    backdrop-filter: blur(6px);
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
    border-radius: 20px;
    background: var(--ui-backdrop);
    box-shadow: 0 0 0 1px var(--ui-divider), 0 32px 80px rgb(0 0 0 / 0.45);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 28px 8px;
  }

  .title {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
  }

  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .sub {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .close {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ui-text) 6%, transparent);
    color: var(--ui-text-2);
    cursor: pointer;
    transition: background 140ms ease, color 140ms ease, transform 140ms ease;
  }

  .close:hover {
    background: color-mix(in srgb, var(--ui-text) 12%, transparent);
    color: var(--ui-text);
  }

  .close:active {
    transform: scale(0.95);
  }

  .body {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr) 330px;
    gap: 24px;
    min-height: 0;
    padding: 12px 28px 28px;
    overflow: auto;
  }

  .stage {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 600px;
    min-width: 0;
    min-height: 0;
    margin: 0 auto;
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
    border: 0;
    border-radius: 16px;
    background: var(--ui-panel);
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.08), 0 0 0 1px var(--ui-divider);
  }

  @media (max-width: 820px) {
    .body {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
