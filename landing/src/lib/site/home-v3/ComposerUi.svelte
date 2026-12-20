<script lang="ts">
  import FeegaUi from './FeegaUi.svelte';
  import Icon from './Icon.svelte';
</script>

<FeegaUi>
  <div class="composer">
    <div class="chips">
      <span class="chip"><Icon name="file" size={11} /><span>pricing-mock.png</span><Icon name="x" size={11} /></span>
      <span class="chip second"><Icon name="file" size={11} /><span>brief.pdf</span><Icon name="x" size={11} /></span>
    </div>

    <p class="input">Match the pricing button on the hero<i class="caret"></i></p>

    <div class="send">
      <span class="model">Claude · Sonnet</span>
      <span class="go"><Icon name="up" size={14} /></span>
    </div>
  </div>
</FeegaUi>

<style>
  .composer {
    display: grid;
    gap: 8px;
    margin: 12px;
    padding: 8px;
    border: 1px solid var(--ui-field-border);
    border-radius: var(--ui-radius-md);
    background: var(--ui-input);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 20px;
    padding: 0 6px;
    border-radius: var(--ui-radius-sm);
    background: color-mix(in srgb, var(--ui-accent) 15%, transparent);
    color: var(--ui-accent);
    font-size: var(--ui-text-xs);
    animation: chip 8s infinite;
  }

  .second {
    animation-name: chip2;
  }

  .input {
    margin: 0;
    color: var(--ui-text);
  }

  .caret {
    display: inline-block;
    width: 1px;
    height: 14px;
    margin-left: 1px;
    vertical-align: middle;
    background: var(--ui-text);
    animation: blink 1s steps(2) infinite;
  }

  .send {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .model {
    padding: 2px 8px;
    border-radius: var(--ui-radius-full);
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
  }

  .go {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  @keyframes chip {
    0%,
    6% {
      opacity: 0;
      transform: translateY(4px);
    }

    12%,
    92% {
      opacity: 1;
      transform: none;
    }

    100% {
      opacity: 0;
    }
  }

  @keyframes chip2 {
    0%,
    22% {
      opacity: 0;
      transform: translateY(4px);
    }

    28%,
    92% {
      opacity: 1;
      transform: none;
    }

    100% {
      opacity: 0;
    }
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .chip {
      animation: none;
    }
  }
</style>
