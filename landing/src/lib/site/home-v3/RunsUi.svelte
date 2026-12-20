<script lang="ts">
  import FeegaUi from './FeegaUi.svelte';
  import Icon from './Icon.svelte';

  const LINES = ['Read Hero.svelte', 'Read Pricing.svelte', 'Edit Hero.svelte'];
</script>

<FeegaUi>
  <div class="runs">
    <span class="running"><span class="spin"><Icon name="spin" size={13} /></span>Agent working</span>

    <ul>
      {#each LINES as line, i (line)}
        <li class="tool l{i + 1}">
          <span class="status"><Icon name="check" size={12} /></span>
          <span class="title">{line}</span>
        </li>
      {/each}
      <li class="tool l4">
        <span class="status"><span class="spin"><Icon name="spin" size={12} /></span></span>
        <span class="title">Edit Pricing.svelte</span>
      </li>
    </ul>
  </div>
</FeegaUi>

<style>
  .runs {
    display: grid;
    gap: 10px;
    padding: 14px;
  }

  .running {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    justify-self: start;
    height: 24px;
    padding: 0 10px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-input);
    color: var(--ui-text);
    font-size: var(--ui-text-xs);
  }

  .spin {
    display: inline-flex;
    animation: spin 1s linear infinite;
  }

  ul {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tool {
    display: flex;
    align-items: center;
    gap: 6px;
    height: var(--ui-hit);
    padding: 0 8px;
    border-radius: var(--ui-radius-md);
    background: var(--ui-input);
    color: var(--ui-text-2);
    opacity: 0;
    animation: line 9s infinite;
  }

  .l2 {
    animation-delay: 1.2s;
  }

  .l3 {
    animation-delay: 2.4s;
  }

  .l4 {
    animation-delay: 3.6s;
  }

  .status {
    display: grid;
    place-items: center;
    width: 14px;
    color: var(--ui-accent);
  }

  @keyframes line {
    0%,
    2% {
      opacity: 0;
      transform: translateY(5px);
    }

    8%,
    92% {
      opacity: 1;
      transform: none;
    }

    100% {
      opacity: 0;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tool {
      opacity: 1;
      animation: none;
    }

    .spin {
      animation: none;
    }
  }
</style>
