<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import Lock from '@lucide/svelte/icons/lock';
  import Copy from '@lucide/svelte/icons/copy';
  import Ui from './real/Ui.svelte';
  import type { AgentCursorView } from '../../../../../inspect/src/webview/agent-place';

  const TICK_MS = 1700;
  const ME = { userId: 'self', initials: 'A', colour: '#2f6bff', title: 'You · andrea@studio.dev' };

  const PEERS = [
    { userId: 'sara', name: 'Sara Rossi', role: 'editor' as const },
    { userId: 'luca', name: 'Luca Bianchi', role: 'viewer' as const }
  ];

  const DESIGNER_ROUTE = [
    { x: 34, y: 42 },
    { x: 148, y: 108 },
    { x: 76, y: 74 }
  ];

  const QA_ROUTE = [
    { x: 210, y: 92 },
    { x: 180, y: 36 },
    { x: 226, y: 124 }
  ];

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

<div class="bleed">
  <div class="window">
    <Ui>
      <div class="bar">
        <span class="route"><i class="live" aria-hidden="true"></i>/ · Hero.svelte</span>
        <div class="right">
          {#if Avatars}
            <Avatars peers={PEERS} me={ME} onjump={() => undefined} />
          {/if}
          <span class="share-btn">Share · Live</span>
          <span class="pub">Publish</span>
        </div>
      </div>

      <div class="stage">
        <div class="site-frame" aria-hidden="true">
          <div class="sf-nav">
            <i class="sf-mark"></i>
            <b>Vela</b>
            <span>Docs</span>
            <span>Pricing</span>
          </div>
          <div class="sf-body">
            <span class="sf-pill">v2.4 · Edge runtime</span>
            <h4>Deploy web apps in two seconds.</h4>
            <p>Instant previews and live team editing straight on your repo.</p>
            <div class="sf-btns">
              <span class="sf-cta">Deploy now →</span>
              <span class="sf-ghost">Read docs</span>
            </div>
            <div class="sf-grid">
              <div><b>14ms</b><span>p95 edge</span></div>
              <div><b>38</b><span>regions</span></div>
            </div>
          </div>
        </div>

        <aside class="relay-popover" aria-label="Encrypted live share link">
          <div class="rp-head">
            <strong>Live link</strong>
            <span class="rp-on">E2E encrypted</span>
          </div>
          <div class="rp-url">
            <Lock size={10} />
            <code>relay.feega.app/s/k9x2</code>
            <Copy size={10} />
          </div>
          <div class="rp-peers">
            <span><b>studio-mac</b> · local repo</span>
            <span>3 peers connected · 1 studio edit</span>
          </div>
        </aside>

        {#if Cursors}
          <Cursors {cursors} {clock} />
        {/if}
      </div>
    </Ui>
  </div>
</div>

<style>
  .bleed {
    display: grid;
    padding: 4px 0 0 22px;
    overflow: hidden;
  }

  .window {
    width: calc(100% + 52px);
    min-height: calc(100% + 18px);
    overflow: hidden;
    border-radius: 12px 0 0 0;
    box-shadow: 0 20px 54px rgba(0, 0, 0, 0.56);
  }

  .window :global(.rui) {
    display: flex;
    flex-direction: column;
    height: 100%;
    border-radius: 0;
    background: #181818;
    box-shadow: none;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    height: 40px;
    padding: 0 64px 0 14px;
    background: #1f1f1f;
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
    font-size: 10.5px;
    color: rgba(240, 238, 233, 0.72);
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
    gap: 7px;
    flex: none;
  }

  .share-btn {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 10px;
    border-radius: 6px;
    background: #2f6bff;
    color: #fff;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
  }

  .pub {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 10px;
    border-radius: 6px;
    background: #262626;
    color: rgba(240, 238, 233, 0.75);
    font-size: 11px;
    font-weight: 500;
  }

  .stage {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(210px, 0.85fr);
    align-items: start;
    gap: 14px;
    flex: 1;
    min-height: 214px;
    padding: 16px 14px 0;
    overflow: hidden;
    background-color: #181818;
    background-image: radial-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px);
    background-size: 18px 18px;
  }

  .site-frame {
    min-height: 236px;
    overflow: hidden;
    border-radius: 9px 9px 0 0;
    background: #faf9f5;
    color: #141416;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
    font-family: var(--sx-font);
  }

  .sf-nav {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid rgba(20, 20, 22, 0.08);
    font-size: 9px;
    color: rgba(20, 20, 22, 0.55);
  }

  .sf-mark {
    width: 9px;
    height: 9px;
    border-radius: 3px;
    background: #141416;
  }

  .sf-nav b {
    font-size: 10px;
    color: #141416;
    margin-right: auto;
  }

  .sf-body {
    display: grid;
    gap: 7px;
    padding: 12px;
  }

  .sf-pill {
    width: max-content;
    padding: 2px 7px;
    border-radius: 999px;
    background: #eceae2;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 8px;
    color: #4b4740;
  }

  .sf-body h4 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.12;
  }

  .sf-body p {
    margin: 0;
    font-size: 9.5px;
    line-height: 1.38;
    color: rgba(20, 20, 22, 0.62);
  }

  .sf-btns {
    display: flex;
    gap: 6px;
    margin-top: 2px;
  }

  .sf-cta {
    padding: 5px 10px;
    border-radius: 999px;
    background: #ff5100;
    color: #fff;
    font-size: 9px;
    font-weight: 600;
  }

  .sf-ghost {
    padding: 5px 9px;
    border: 1px solid rgba(20, 20, 22, 0.15);
    border-radius: 999px;
    font-size: 9px;
    color: #141416;
  }

  .sf-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-top: 6px;
  }

  .sf-grid div {
    padding: 7px 8px;
    border-radius: 7px;
    background: #141416;
    color: #fff;
  }

  .sf-grid b {
    display: block;
    font-size: 11px;
  }

  .sf-grid span {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 8px;
    color: rgba(255, 255, 255, 0.55);
  }

  .relay-popover {
    display: grid;
    gap: 9px;
    padding: 12px;
    border-radius: 10px;
    background: #222222;
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.52);
    font-family: var(--sx-font);
  }

  .rp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .rp-head strong {
    font-size: 12px;
    font-weight: 500;
    color: var(--site-ink);
  }

  .rp-on {
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(48, 164, 108, 0.18);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 8.5px;
    color: #4ade80;
  }

  .rp-url {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 7px 8px;
    border-radius: 7px;
    background: #141414;
    color: rgba(240, 238, 233, 0.65);
  }

  .rp-url code {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    color: var(--site-ink);
  }

  .rp-peers {
    display: grid;
    gap: 3px;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    color: rgba(240, 238, 233, 0.52);
  }

  .rp-peers b {
    color: #ff8a57;
    font-weight: 500;
  }

  @media (min-width: 900px) {
    .bleed {
      padding: 4px 0 0 26px;
    }
  }
</style>
