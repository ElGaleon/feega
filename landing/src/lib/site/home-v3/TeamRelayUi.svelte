<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import Ui from './real/Ui.svelte';
  import type { AgentCursorView } from '../../../../../inspect/src/webview/agent-place';

  const TICK_MS = 1700;
  const ME = { userId: 'self', initials: 'A', colour: '#2f6bff', title: 'You · andrea@studio.dev' };

  const PEERS = [
    { userId: 'sara', name: 'Sara Rossi', role: 'editor' as const },
    { userId: 'luca', name: 'Luca Bianchi', role: 'viewer' as const }
  ];

  const DESIGNER_ROUTE = [
    { x: 18, y: 24 },
    { x: 96, y: 82 },
    { x: 44, y: 52 }
  ];

  const QA_ROUTE = [
    { x: 182, y: 78 },
    { x: 192, y: 24 },
    { x: 158, y: 86 }
  ];

  const MACHINES = [
    { name: 'studio-mac', badge: 'E2E relay', meta: 'local repo · live link', state: 'encrypted' },
    { name: 'team-cloud', badge: 'self-hosted', meta: 'Linux · 4 vCPU', state: 'realtime' },
    { name: 'client studio', badge: '1 change', meta: 'Hero copy · ready', state: 'publish' }
  ] as const;

  const cursorsAt = (step: number): AgentCursorView[] => [
    { id: 'designer', name: 'designer', seed: 'feega', provider: '', color: '#2f6bff', label: 'editing Hero', at: Date.now(), point: DESIGNER_ROUTE[step % DESIGNER_ROUTE.length] },
    { id: 'qa', name: 'qa agent', seed: 'qa-agent', provider: '', color: '#ff5100', label: '', at: Date.now(), point: QA_ROUTE[step % QA_ROUTE.length] }
  ];

  let Avatars = $state.raw<Component<any> | null>(null);
  let Cursors = $state.raw<Component<any> | null>(null);
  let cursors = $state.raw<AgentCursorView[]>(cursorsAt(0));
  let clock = $state(Date.now());

  onMount(() => {
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      clock = Date.now();
      cursors = cursorsAt(step);
    }, TICK_MS);

    void Promise.all([
      import('../../../../../inspect/src/webview/PeerAvatars.svelte'),
      import('../../../../../inspect/src/webview/AgentCursors.svelte')
    ]).then(([avatars, agents]) => {
      Avatars = avatars.default;
      Cursors = agents.default;
    });

    return () => clearInterval(timer);
  });
</script>

<div class="team-relay">
  <div class="collab">
    <Ui>
      <div class="bar">
        <span class="route"><i class="live" aria-hidden="true"></i>/ · Hero.svelte</span>
        <div class="right">
          {#if Avatars}
            <Avatars peers={PEERS} me={ME} onjump={() => undefined} />
          {/if}
          <span class="pub">Publish</span>
        </div>
      </div>

      <div class="stage">
        <div class="wire">
          <span class="kicker"></span>
          <span class="h1"></span>
          <span class="h1 short"></span>
          <div class="btns">
            <span class="cta"></span>
            <span class="ghost"></span>
          </div>
        </div>
        {#if Cursors}
          <Cursors {cursors} {clock} />
        {/if}
      </div>
    </Ui>
  </div>

  <ul class="nodes">
    {#each MACHINES as item (item.name)}
      <li>
        <div class="top">
          <span class="name">{item.name}</span>
          <span class="tag">{item.badge}</span>
        </div>
        <div class="bottom">
          <span class="meta">{item.meta}</span>
          <span class="state"><i class="dot" aria-hidden="true"></i>{item.state}</span>
        </div>
      </li>
    {/each}
  </ul>
</div>

<style>
  .team-relay {
    display: grid;
    grid-template-columns: 1fr;
    gap: 12px;
    align-items: stretch;
  }

  .collab {
    min-width: 0;
  }

  .collab :global(.rui) {
    display: flex;
    flex-direction: column;
    border-radius: 14px;
    background: #141417;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    height: 44px;
    padding: 0 12px 0 14px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .route {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 11px;
    color: rgba(255, 255, 255, 0.7);
  }

  .live {
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 50%;
    background: #30d158;
  }

  .right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
  }

  .pub {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 11px;
    border-radius: 999px;
    background: #2f6bff;
    color: #fff;
    font-size: 11px;
    font-weight: 600;
  }

  .stage {
    position: relative;
    display: grid;
    align-content: center;
    flex: 1;
    min-height: 168px;
    padding: 20px 24px;
    background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
    background-size: 18px 18px;
  }

  .wire {
    display: grid;
    gap: 9px;
    max-width: 240px;
  }

  .kicker {
    width: 54px;
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 81, 0, 0.6);
  }

  .h1 {
    height: 12px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.14);
  }

  .h1.short {
    width: 64%;
  }

  .btns {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }

  .cta {
    width: 82px;
    height: 24px;
    border-radius: 999px;
    background: #2f6bff;
  }

  .ghost {
    width: 60px;
    height: 24px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
  }

  .nodes {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .nodes li {
    display: grid;
    gap: 6px;
    padding: 12px 14px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    background: #141417;
  }

  .top,
  .bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .name {
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: #fff;
  }

  .tag {
    padding: 2px 7px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    color: rgba(255, 255, 255, 0.72);
    white-space: nowrap;
  }

  .meta {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.48);
  }

  .state {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: #5b8dff;
    white-space: nowrap;
  }

  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }

  @media (min-width: 720px) {
    .team-relay {
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    }
  }
</style>
