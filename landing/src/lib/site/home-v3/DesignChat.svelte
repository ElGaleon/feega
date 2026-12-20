<script lang="ts">
  import { onMount } from 'svelte';
  import AgentAvatar from '../../../../../inspect/src/webview/AgentAvatar.svelte';
  import { Badge } from '../../../../../inspect/src/webview/agent-badge';
  import { reveal } from './ramps';

  const STEP_SPAN = 0.05;

  const ASK = { at: 0.01, text: 'make the hero warmer, the button a pill, and the middle card bigger' };

  const STEPS = [
    { at: 0.05, text: 'read Hero.svelte' },
    { at: 0.1, text: 'edit heading text' },
    { at: 0.36, text: 'edit button fill and radius' },
    { at: 0.68, text: 'edit card size' }
  ];

  const DONE_AT = 0.82;

  let mounted = $state(false);

  onMount(() => (mounted = true));
</script>

<aside class="chat" aria-label="an agent editing the page">
  <header>
    {#if mounted}
      <AgentAvatar seed="claude" provider="claude" label="Claude" size={24} badge={Badge.Hidden} />
    {/if}
    <b>Claude</b>
  </header>

  <div class="body">
    <div class="row" style="--o: {reveal(ASK.at, STEP_SPAN)}"><p class="ask">{ASK.text}</p></div>

    <ul>
      {#each STEPS as step (step.text)}
        <li class="row" style="--o: {reveal(step.at, STEP_SPAN)}"><span><i></i>{step.text}</span></li>
      {/each}
    </ul>

    <div class="row" style="--o: {reveal(DONE_AT, STEP_SPAN)}"><p class="done">done. 3 edits on the page.</p></div>
  </div>

  <div class="composer">ask claude...</div>
</aside>

<style>
  .chat {
    position: absolute;
    right: var(--gutter);
    bottom: 12px;
    left: var(--gutter);
    z-index: 5;
    display: grid;
    gap: 10px;
    padding: 12px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 14px;
    background: #171717;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
    color: #fff;
    font-family: var(--sx-font);
    font-size: 15px;
  }

  header {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  header b {
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .body {
    display: grid;
  }

  .row {
    max-height: calc(var(--o) * 64px);
    overflow: hidden;
    opacity: var(--o);
  }

  p {
    margin: 0;
  }

  .ask {
    margin-left: auto;
    width: fit-content;
    max-width: 92%;
    padding: 8px 12px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.09);
  }

  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li span {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    padding: 6px 10px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.06);
    font-family: 'Fragment Mono', monospace;
    font-size: 13px;
  }

  li i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #2f6bff;
  }

  .done {
    color: #ff7a3d;
  }

  .composer {
    display: none;
    padding: 10px 12px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 10px;
    color: rgba(255, 255, 255, 0.45);
  }

  @media (min-width: 900px) {
    .chat {
      left: auto;
      top: 170px;
      bottom: auto;
      width: 340px;
      padding: 14px;
    }

    .composer {
      display: block;
    }
  }
</style>
