<script lang="ts">
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import { PILL } from './pill-place';

  let { onask }: { onask: () => void } = $props();
</script>

<button type="button" class="pill" style="width:{PILL.w}px;height:{PILL.h}px" title="Ask your agent to change this element. Its work waits for your approval." data-testid="ask-agent-pill" onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), onask())}><Sparkles size={12} />Ask agent</button>

<style>
  @property --ring-angle {
    syntax: '<angle>';
    inherits: false;
    initial-value: 0deg;
  }

  .pill {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 0 14px;
    border: 0;
    border-radius: 999px;
    background: #0b0b10;
    color: #fff;
    font: inherit;
    font-size: var(--ui-text-xs);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
  }

  .pill::before,
  .pill::after {
    content: '';
    position: absolute;
    inset: -3px;
    border-radius: 999px;
    background: conic-gradient(from var(--ring-angle), #ff5100, #004dff, #ff5100);
    animation: ring-turn 4s linear infinite;
    pointer-events: none;
  }

  .pill::before {
    padding: 1.5px;
    mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    mask-composite: exclude;
    -webkit-mask-composite: xor;
  }

  .pill::after {
    z-index: -1;
    inset: -2px;
    filter: blur(9px);
    opacity: 0.5;
    animation:
      ring-turn 4s linear infinite,
      glow-pulse 3.2s ease-in-out infinite;
  }

  @keyframes ring-turn {
    to {
      --ring-angle: 360deg;
    }
  }

  @keyframes glow-pulse {
    50% {
      opacity: 0.22;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pill::before,
    .pill::after {
      animation: none;
    }
  }
</style>
