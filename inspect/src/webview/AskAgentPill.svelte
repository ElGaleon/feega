<script lang="ts">
  import Sparkles from '@lucide/svelte/icons/sparkles';

  let { onask }: { onask: () => void } = $props();
</script>

<button type="button" class="pill" title="Ask your agent to change this element. Its work waits for your approval." data-testid="ask-agent-pill" onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), onask())}><Sparkles size={11} />Ask agent</button>

<style>
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 18px;
    padding: 0 7px;
    border: 0;
    border-radius: var(--ui-radius-full);
    background: var(--ui-panel);
    box-shadow: inset 0 0 0 1px var(--ui-accent);
    color: var(--ui-text);
    font: inherit;
    font-size: var(--ui-text-xs);
    white-space: nowrap;
    pointer-events: auto;
    cursor: pointer;
  }

  .pill:hover {
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
  }
</style>
