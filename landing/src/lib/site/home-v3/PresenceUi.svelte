<script lang="ts">
  import { onMount } from 'svelte';
  import FeegaUi from './FeegaUi.svelte';
  import AgentAvatar from '../../../../../inspect/src/webview/AgentAvatar.svelte';
  import { Badge } from '../../../../../inspect/src/webview/agent-badge';

  const PEOPLE = [
    { name: 'Sara Rossi', role: 'Editor', toggle: 'Make viewer' },
    { name: 'Luca Bianchi', role: 'Viewer', toggle: 'Make editor' }
  ];

  let mounted = $state(false);

  onMount(() => (mounted = true));
</script>

<FeegaUi>
  <div class="who">
    <h3>Who is here</h3>

    <ul>
      {#each PEOPLE as person (person.name)}
        <li>
          <span class="face">{person.name[0]}</span>
          <span class="name">{person.name}</span>
          <span class="role">{person.role}</span>
          <span class="text">{person.toggle}</span>
          <span class="text">Remove</span>
        </li>
      {/each}
    </ul>

    <span class="stop">Stop sharing</span>

    {#if mounted}
      <div class="cursor one" style="--tone: #0a84ff">
        <svg class="arrow" width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><path d="M2 2 L2 21 L7.2 16.4 L10.6 24 L14.2 22.4 L10.8 14.9 L17.6 14.6 Z" fill="#0a84ff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" /></svg>
        <span class="tag"><AgentAvatar seed="claude" provider="claude" label="claude" size={20} badge={Badge.Hidden} busy />claude<span class="doing">editing Hero</span></span>
      </div>
      <div class="cursor two" style="--tone: #ff5a14">
        <svg class="arrow" width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><path d="M2 2 L2 21 L7.2 16.4 L10.6 24 L14.2 22.4 L10.8 14.9 L17.6 14.6 Z" fill="#ff5a14" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" /></svg>
        <span class="tag"><AgentAvatar seed="codex" provider="codex" label="codex" size={20} badge={Badge.Hidden} busy />codex</span>
      </div>
    {/if}
  </div>
</FeegaUi>

<style>
  .who {
    position: relative;
    display: grid;
    gap: 10px;
    padding: 14px 14px 64px;
  }

  h3 {
    margin: 0;
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: var(--ui-text-sm);
  }

  .face {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--ui-input);
    color: var(--ui-text-2);
    font-size: 10px;
  }

  .name {
    flex: 1 1 70px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role {
    color: var(--ui-text-3);
  }

  .text {
    color: var(--ui-accent);
    text-decoration: underline;
  }

  .stop {
    padding: 6px 10px;
    border: 1px solid var(--ui-field-border);
    border-radius: var(--ui-radius-md);
    color: var(--ui-red);
    font-size: var(--ui-text-sm);
    text-align: center;
  }

  .cursor {
    position: absolute;
    transform-origin: 0 0;
    scale: 0.85;
    animation: roam 7s ease-in-out infinite;
  }

  .one {
    right: 40%;
    bottom: 22px;
  }

  .two {
    right: 6%;
    bottom: 4px;
    animation-delay: -3.5s;
  }

  .arrow {
    display: block;
    filter: drop-shadow(0 2px 4px #0006);
  }

  .tag {
    position: absolute;
    top: 0;
    left: 16px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px 3px 3px;
    border-radius: 999px;
    background: var(--tone);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: 0 4px 14px #0005;
  }

  .doing {
    font-weight: 500;
    opacity: 0.85;
  }

  @keyframes roam {
    0%,
    100% {
      translate: 0 0;
    }

    50% {
      translate: -12px -4px;
    }
  }
</style>
