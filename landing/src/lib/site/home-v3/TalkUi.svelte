<script lang="ts">
  import FeegaUi from './FeegaUi.svelte';
  import Icon from './Icon.svelte';

  const WORDS = ['make', 'the', 'button', 'bigger', 'and', 'blue'];
</script>

<FeegaUi>
  <div class="talk">
    <p class="live" aria-live="off">
      {#each WORDS as word, i (i)}<span class="w" style="--i: {i}">{word}</span>{' '}{/each}
    </p>

    <div class="row">
      <span class="idle"><Icon name="mic" size={13} />Talk</span>
      <span class="rec"><i class="dot"></i><span class="time">0:07</span></span>
    </div>
  </div>
</FeegaUi>

<style>
  .talk {
    display: grid;
    gap: 14px;
    padding: 16px;
  }

  .live {
    min-height: 40px;
    margin: 0;
    padding: 8px 12px;
    border-radius: var(--ui-radius-md);
    background: var(--ui-input);
    color: var(--ui-text);
    font-size: 15px;
  }

  .w {
    opacity: 0;
    animation: word 7s infinite;
    animation-delay: calc(var(--i) * 0.5s);
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .idle,
  .rec {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 8px;
    border-radius: var(--ui-radius-md);
    font-size: var(--ui-text-xs);
  }

  .idle {
    color: var(--ui-text-2);
  }

  .rec {
    background: color-mix(in srgb, var(--ui-text) 14%, transparent);
    color: var(--ui-text);
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ui-red);
    animation: pulse 1.1s ease-in-out infinite;
  }

  .time {
    font-variant-numeric: tabular-nums;
  }

  @keyframes word {
    0%,
    2% {
      opacity: 0;
    }

    6%,
    88% {
      opacity: 1;
    }

    96%,
    100% {
      opacity: 0;
    }
  }

  @keyframes pulse {
    50% {
      opacity: 0.35;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .w {
      opacity: 1;
      animation: none;
    }
  }
</style>
