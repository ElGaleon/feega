<script lang="ts">
  import { onMount } from 'svelte';
  import AgentAvatar from '../../../../../inspect/src/webview/AgentAvatar.svelte';
  import { Badge } from '../../../../../inspect/src/webview/agent-badge';
  import { reveal } from './ramps';

  const STEP_SPAN = 0.05;

  const ASK = { at: 0.01, text: 'change the headline, make the button blue, and left align the hero' };

  const STEPS = [
    { at: 0.05, text: 'read Hero.svelte' },
    { at: 0.1, text: 'edit heading text' },
    { at: 0.38, text: 'edit button style' },
    { at: 0.7, text: 'edit hero layout' }
  ];

  const DONE_AT = 0.86;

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

    <div class="row" style="--o: {reveal(DONE_AT, STEP_SPAN)}"><p class="done">done. 3 edits in every frame.</p></div>
  </div>

  <div class="composer">ask claude...</div>
</aside>

<style>
  .chat {
    z-index: 5;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 68px 14px 12px;
    font-size: 13px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    background: #171717;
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
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0 6px;
  }

  .body ul {
    display: contents;
  }

  .body .row:first-child {
    flex-basis: 100%;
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

  .composer {
    margin-top: auto;
  }

  @media (min-width: 900px) {
    .chat {
      font-size: 15px;
      padding: 88px 18px 18px;
      border-right: 1px solid rgba(255, 255, 255, 0.1);
      border-bottom: 0;
    }

    .composer {
      display: block;
    }

    .body {
      display: grid;
    }

    .body ul {
      display: grid;
    }
  }
</style>
