<script lang="ts">
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import { PILL } from './pill-place';

  let { onask }: { onask: () => void } = $props();
</script>

<span class="ring" style="width:{PILL.w}px;height:{PILL.h}px"><button type="button" class="pill" title="Ask your agent to change this element. Its work waits for your approval." data-testid="ask-agent-pill" onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), onask())}><Sparkles size={12} />Ask agent</button></span>

<style>
  @property --ring-angle {
    syntax: '<angle>';
    inherits: false;
    initial-value: 0deg;
  }

  .ring {
    --ring-tint: color-mix(in srgb, var(--ui-accent) 40%, white);
    position: relative;
    isolation: isolate;
    display: block;
    box-sizing: border-box;
    padding: 1.5px;
    border-radius: 999px;
    background: conic-gradient(from var(--ring-angle), var(--ui-accent), var(--ring-tint), var(--ui-accent));
    animation: ring-turn 5s linear infinite;
  }

  .ring::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 999px;
    background: inherit;
    filter: blur(8px);
    opacity: 0.3;
    animation: glow-pulse 3.2s ease-in-out infinite;
  }

  .pill {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ui-text) 9%, var(--ui-panel));
    color: var(--ui-text);
    font: inherit;
    font-size: var(--ui-text-xs);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
  }

  @keyframes ring-turn {
    to {
      --ring-angle: 360deg;
    }
  }

  @keyframes glow-pulse {
    50% {
      opacity: 0.12;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ring,
    .ring::after {
      animation: none;
    }
  }
</style>
