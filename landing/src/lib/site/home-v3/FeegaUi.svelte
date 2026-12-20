<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="fui">{@render children()}</div>

<style>
  .fui {
    --ui-accent: #0a84ff;
    --ui-accent-ink: #fff;
    --ui-red: #ff453a;
    --ui-panel: #181818;
    --ui-text: #cccccc;
    --ui-text-2: color-mix(in srgb, var(--ui-text) 60%, transparent);
    --ui-text-3: color-mix(in srgb, var(--ui-text) 40%, transparent);
    --ui-divider: #2b2b2b;
    --ui-input: color-mix(in srgb, var(--ui-text) 9%, var(--ui-panel));
    --ui-field-border: color-mix(in srgb, var(--ui-text) 14%, transparent);
    --ui-radius-sm: 4px;
    --ui-radius-md: 6px;
    --ui-radius-lg: 10px;
    --ui-radius-full: 9999px;
    --ui-text-xs: 11px;
    --ui-text-sm: 12px;
    --ui-text-md: 13px;
    --ui-hit: 24px;
    width: 100%;
    overflow: hidden;
    border-radius: var(--ui-radius-lg);
    background: var(--ui-panel);
    box-shadow: 0 0 0 1px var(--ui-divider);
    color: var(--ui-text);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
    font-size: var(--ui-text-md);
    line-height: 1.4;
  }

  @media (prefers-reduced-motion: reduce) {
    .fui :global(*) {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
    }
  }
</style>
