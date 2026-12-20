<script lang="ts">
  import FeegaUi from './FeegaUi.svelte';
  import Icon from './Icon.svelte';

  const STEPS = ['Read Hero.svelte', 'Read Pricing.svelte', 'Edit Hero.svelte'];
</script>

<FeegaUi>
  <div class="loop" aria-label="the Feega agent chat editing a page, then a review card to approve">
    <div class="chat">
      <p class="user">make the hero cta match the pricing button</p>

      <ul>
        {#each STEPS as step, i (step)}
          <li class="tool s{i + 1}">
            <span class="tool-status"><Icon name="check" size={12} /></span>
            <span class="tool-title">{step}</span>
            <Icon name="caret" size={12} />
          </li>
        {/each}
      </ul>

      <span class="changed">Changed 1 file <Icon name="caret" size={12} /></span>
    </div>

    <div class="deck">
      <div class="head">
        <div class="track"><div class="fill"></div></div>
        <span class="count">2 left</span>
      </div>

      <div class="stack">
        <article class="card back"></article>
        <article class="card front">
          <h4>make the cta a pill</h4>
          <p>claude · /pricing · 1 file</p>
          <span class="stamp">apply</span>
        </article>
      </div>

      <div class="actions">
        <span class="act circle"><Icon name="x" size={16} /></span>
        <span class="act circle"><Icon name="clock" size={14} /></span>
        <span class="act primary"><Icon name="check" size={14} />Apply changes</span>
        <span class="act circle"><Icon name="refresh" size={14} /></span>
      </div>
    </div>
  </div>
</FeegaUi>

<style>
  .loop {
    --cycle: 10s;
    display: grid;
    gap: 14px;
    padding: 14px;
  }

  .chat {
    display: grid;
    gap: 6px;
  }

  .user {
    margin: 0;
    justify-self: end;
    max-width: 90%;
    padding: 6px 10px;
    border-radius: var(--ui-radius-md);
    background: var(--ui-input);
    color: var(--ui-text);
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
    animation: tick var(--cycle) infinite;
  }

  .s1 {
    animation-delay: 0s;
  }

  .s2 {
    animation-name: tick2;
  }

  .s3 {
    animation-name: tick3;
  }

  .tool-title {
    flex: 1;
  }

  .tool-status {
    display: grid;
    place-items: center;
    width: 14px;
    color: var(--ui-accent);
  }

  .changed {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    justify-self: start;
    padding: 2px 8px;
    border-radius: var(--ui-radius-md);
    background: var(--ui-input);
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    opacity: 0;
    animation: changed var(--cycle) infinite;
  }

  .deck {
    display: grid;
    gap: 12px;
    padding: 12px;
    border-radius: 14px;
    background: color-mix(in srgb, var(--ui-text) 6%, #101010);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .track {
    flex: 1;
    height: 4px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--ui-divider);
  }

  .fill {
    width: 33%;
    height: 100%;
    border-radius: 999px;
    background: var(--ui-text);
    animation: progress var(--cycle) infinite;
  }

  .count {
    color: var(--ui-text-2);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .stack {
    position: relative;
    min-height: 86px;
    padding-bottom: 10px;
  }

  .card {
    padding: 16px;
    border-radius: 16px;
    background: var(--ui-panel);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.3), 0 0 0 1px var(--ui-divider);
  }

  .back {
    position: absolute;
    inset: 0 0 10px;
    background: color-mix(in srgb, var(--ui-text) 3%, var(--ui-panel));
    transform: translateY(8px) scale(0.96);
  }

  .front {
    position: relative;
    animation: swipe var(--cycle) infinite;
  }

  h4 {
    margin: 0 0 4px;
    color: var(--ui-text);
    font-size: 17px;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  .front p {
    margin: 0;
    color: var(--ui-text-2);
    font-size: 13px;
  }

  .stamp {
    position: absolute;
    top: 14px;
    right: 14px;
    padding: 2px 10px;
    border: 2px solid var(--ui-accent);
    border-radius: 6px;
    color: var(--ui-accent);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    opacity: 0;
    animation: stamp var(--cycle) infinite;
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }

  .act {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 34px;
    color: var(--ui-text-2);
  }

  .circle {
    width: 34px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ui-text) 8%, transparent);
  }

  .primary {
    padding: 0 16px;
    border-radius: 999px;
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  @keyframes tick {
    0%,
    4% {
      opacity: 0;
      transform: translateY(6px);
    }

    8%,
    90% {
      opacity: 1;
      transform: none;
    }

    96%,
    100% {
      opacity: 0;
    }
  }

  @keyframes tick2 {
    0%,
    14% {
      opacity: 0;
      transform: translateY(6px);
    }

    18%,
    90% {
      opacity: 1;
      transform: none;
    }

    96%,
    100% {
      opacity: 0;
    }
  }

  @keyframes tick3 {
    0%,
    24% {
      opacity: 0;
      transform: translateY(6px);
    }

    28%,
    90% {
      opacity: 1;
      transform: none;
    }

    96%,
    100% {
      opacity: 0;
    }
  }

  @keyframes changed {
    0%,
    34% {
      opacity: 0;
    }

    38%,
    90% {
      opacity: 1;
    }

    96%,
    100% {
      opacity: 0;
    }
  }

  @keyframes swipe {
    0%,
    55% {
      transform: none;
      opacity: 1;
    }

    62% {
      transform: none;
    }

    78% {
      transform: translateX(140%) rotate(10deg);
      opacity: 0;
    }

    79%,
    88% {
      transform: translateX(-4%) rotate(0);
      opacity: 0;
    }

    96%,
    100% {
      transform: none;
      opacity: 1;
    }
  }

  @keyframes stamp {
    0%,
    58% {
      opacity: 0;
    }

    66%,
    74% {
      opacity: 1;
    }

    80%,
    100% {
      opacity: 0;
    }
  }

  @keyframes progress {
    0%,
    78% {
      width: 33%;
    }

    88%,
    100% {
      width: 66%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tool,
    .changed,
    .stamp {
      opacity: 1;
      animation: none;
    }

    .stamp {
      opacity: 0;
    }

    .front,
    .fill {
      animation: none;
    }
  }
</style>
