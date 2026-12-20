<script lang="ts">
  import FeegaUi from './FeegaUi.svelte';
  import Icon from './Icon.svelte';
</script>

<FeegaUi>
  <div class="bar">
    <span class="spacer"></span>
    <span class="chip">Invite client</span>
    <span class="chip">Changes<span class="count">1</span></span>
    <span class="publish">Publish</span>
  </div>

  <div class="field">
    <div class="head">
      <span class="label">Headline</span>
      <span class="saved"><Icon name="check" size={12} />Saved</span>
    </div>
    <div class="input"><span class="typed">Scent, made for you.</span><i class="caret"></i></div>
  </div>
</FeegaUi>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    padding: 0 14px 0 20px;
    border-bottom: 1px solid var(--ui-divider);
  }

  .spacer {
    flex: 1;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 12px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-input);
    color: var(--ui-text-2);
    font-size: var(--ui-text-sm);
    white-space: nowrap;
  }

  .count {
    min-width: 16px;
    padding: 0 5px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
    font-size: 10px;
    line-height: 16px;
    text-align: center;
  }

  .publish {
    display: inline-flex;
    align-items: center;
    height: 26px;
    padding: 0 14px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
    font-size: var(--ui-text-sm);
  }

  .field {
    display: grid;
    gap: 6px;
    padding: 14px 20px 18px;
  }

  .head {
    display: flex;
    align-items: center;
  }

  .label {
    color: var(--ui-text);
    font-size: var(--ui-text-sm);
  }

  .saved {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    margin-left: auto;
    color: var(--ui-accent);
    font-size: var(--ui-text-xs);
    animation: saved 6s infinite;
  }

  .input {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    border: 1px solid var(--ui-field-border);
    border-radius: var(--ui-radius-sm);
    outline: 2px solid var(--ui-accent);
    outline-offset: -1px;
    background: var(--ui-input);
    color: var(--ui-text);
  }

  .typed {
    display: inline-block;
    overflow: hidden;
    white-space: nowrap;
    animation: type 6s steps(20, end) infinite;
  }

  .caret {
    width: 1px;
    height: 15px;
    margin-left: 1px;
    background: var(--ui-text);
    animation: blink 1s steps(2) infinite;
  }

  @keyframes type {
    0% {
      width: 0;
    }

    50%,
    100% {
      width: 20ch;
    }
  }

  @keyframes saved {
    0%,
    55% {
      opacity: 0;
    }

    62%,
    100% {
      opacity: 1;
    }
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .typed {
      animation: none;
    }
  }
</style>
