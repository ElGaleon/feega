<script lang="ts">
  import { onMount } from 'svelte';
  import PersonaAvatar from '../../../../../inspect/src/webview/PersonaAvatar.svelte';
  import { Idle } from '../../../../../inspect/src/webview/avatar-motion';
  import { LOGOS } from '../surface/logos';

  const APPS = [
    { name: 'posthog', role: 'analytics', icon: LOGOS.PostHog },
    { name: 'github', role: 'prs & repo', icon: LOGOS.GitHub },
    { name: 'linear', role: 'issues', icon: LOGOS.Linear },
    { name: 'slack', role: 'alerts', icon: LOGOS.Slack },
    { name: 'figma', role: 'designs', icon: LOGOS.Figma },
    { name: 'notion', role: 'docs', icon: LOGOS.Notion }
  ] as const;

  let mounted = $state(false);

  onMount(() => (mounted = true));
</script>

<div class="connectors">
  <div class="hub">
    <span class="agent">
      {#if mounted}
        <PersonaAvatar seed="feega" color="#ff5100" label="Feega agents" size={22} idle={Idle.Alive} />
      {/if}
      <span>proactive agents</span>
    </span>
    <span class="status"><i class="dot" aria-hidden="true"></i>{APPS.length} connected</span>
  </div>

  <ul class="apps">
    {#each APPS as app (app.name)}
      <li>
        <span class="icon">{@html app.icon}</span>
        <span class="meta">
          <strong>{app.name}</strong>
          <em>{app.role}</em>
        </span>
      </li>
    {/each}
  </ul>
</div>

<style>
  .connectors {
    display: grid;
    gap: 12px;
    padding: 16px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    background: #141417;
    color: #fff;
    font-family: var(--sx-font);
  }

  .hub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .agent {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
  }

  .status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 11px;
    color: #5b8dff;
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  .apps {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 520px) {
    .apps {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  li {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 10px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    background: #1a1a1f;
  }

  .icon {
    display: inline-flex;
    flex: none;
    width: 18px;
    height: 18px;
    color: rgba(255, 255, 255, 0.9);
  }

  .icon :global(svg) {
    width: 18px;
    height: 18px;
  }

  .meta {
    display: grid;
    min-width: 0;
    gap: 1px;
  }

  strong {
    font-size: 13px;
    font-weight: 500;
    line-height: 1.1;
    color: #fff;
  }

  em {
    font-style: normal;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    color: rgba(255, 255, 255, 0.48);
  }
</style>
