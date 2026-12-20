<script lang="ts">
  import { onMount, tick, type Component } from 'svelte';
  import RotateCw from '@lucide/svelte/icons/rotate-cw';
  import PanelLeft from '@lucide/svelte/icons/panel-left';
  import Share2 from '@lucide/svelte/icons/share-2';
  import Ui from './real/Ui.svelte';
  import { AiState } from '../../../../../inspect/src/messages';
  import { ItemKind } from '../../../../../inspect/src/host/ai/transcript';
  import { ToolStatus } from '../../../../../inspect/src/host/ai/agent-session';
  import { ChatDetail } from '../../../../../inspect/src/chat-detail';
  import { ai, chatState } from '../../../../../inspect/src/webview/ai-state.svelte';
  import { chatDetail } from '../../../../../inspect/src/webview/chat-detail.svelte';

  const DIFF_BEFORE = ['.cta {', '  background: #141416;', '  border-radius: 6px;', '}'].join('\n');
  const DIFF_AFTER = ['.cta {', '  background: #2f6bff;', '  border-radius: 999px;', '}'].join('\n');
  const SPARK_DESKTOP = [38, 52, 46, 68, 62, 84, 96];
  const SPARK_PHONE = [42, 58, 52, 76, 94];

  let Panel = $state.raw<Component<any> | null>(null);
  let props = $state.raw<Record<string, unknown>>({});
  let root: HTMLElement | undefined = $state();

  const openDiffs = (): void => {
    root?.querySelectorAll<HTMLDetailsElement>('details[data-testid="ai-tool"]').forEach((tool) => {
      if (tool.querySelector('.diff')) {
        tool.open = true;
      }
    });
  };

  onMount(async () => {
    const panelMod = await import('../../../../../inspect/src/webview/AiPanel.svelte');
    const store = chatState();

    ai.agents = [{ id: 'codex', label: 'your agent', installed: true, install: '', adapter: true }] as typeof ai.agents;
    ai.listed = true;
    chatDetail.level = ChatDetail.Full;

    store.agent = 'codex';
    store.state = AiState.Ready;
    store.items = [
      { kind: ItemKind.User, text: 'add a live cashflow card to the hero and make the CTA solid blue on desktop & phone', context: null },
      { kind: ItemKind.Tool, tool: { id: 'r1', title: 'Read Hero.svelte', kind: 'read', status: ToolStatus.Done, diffs: [] } },
      {
        kind: ItemKind.Tool,
        tool: {
          id: 'e1',
          title: 'Edit Hero.svelte',
          kind: 'edit',
          status: ToolStatus.Done,
          diffs: [{ path: 'src/lib/Hero.svelte', before: DIFF_BEFORE, after: DIFF_AFTER }]
        }
      },
      { kind: ItemKind.Agent, text: 'Done. Added the live cashflow card and updated .cta across Desktop 1440 and Phone 390.' }
    ];

    props = { store, title: 'Designer', seed: 'feega', slug: 'feega', context: null, tohost: () => undefined, capture: async () => null };
    Panel = panelMod.default;
    await tick();
    openDiffs();
    setTimeout(openDiffs, 120);
  });
</script>

<article class="box">
  <header class="card-head">
    <h3>or let your agents build.</h3>
    <p>describe what you want in plain words — your agent reads components, writes clean diffs, and updates every breakpoint.</p>
  </header>

  <div class="editor" bind:this={root}>
    <header class="topbar" aria-hidden="true">
      <div class="tb-left">
        <span class="tb-side on"><PanelLeft size={12} /></span>
        <img class="tb-logo" src="/site/favicon.svg" alt="" width="15" height="15" />
        <span class="tb-url">
          <i class="live-dot"></i>
          <span>/treasury</span>
          <RotateCw size={10} />
        </span>
      </div>
      <div class="tb-right">
        <span class="tb-btn"><Share2 size={10} />Share</span>
        <span class="tb-btn primary">Publish</span>
      </div>
    </header>

    <div class="workspace">
      <div class="chat">
        <Ui>
          {#if Panel}
            <Panel {...props} />
          {/if}
        </Ui>
      </div>

      <div class="preview" aria-hidden="true">
        <div class="frame desktop">
          <span class="frame-head"><span>Desktop 1440</span><em class="ok">updated</em></span>
          <div class="kova">
            <div class="k-nav">
              <span class="k-brand">
                <i class="k-mark"></i>
                KOVA
              </span>
              <span class="k-links">
                <span>Treasury</span>
                <span>Cards</span>
                <span>API</span>
              </span>
              <span class="k-login">Log in</span>
            </div>

            <div class="k-hero">
              <div class="k-copy">
                <span class="k-eyebrow">TREASURY OS</span>
                <h4>Modern finance for fast teams.</h4>
                <p>Automated yields, global payouts, and live cash visibility in one place.</p>
                <div class="k-actions">
                  <span class="k-cta">Open account →</span>
                  <span class="k-ghost">Sandbox</span>
                </div>
              </div>

              <div class="k-metric">
                <div class="km-top">
                  <span>Net cashflow</span>
                  <em class="km-up">+18.4%</em>
                </div>
                <strong class="km-val">$248,920</strong>
                <div class="km-bars">
                  {#each SPARK_DESKTOP as height, index (index)}
                    <i class:hi={index >= 5} style:height="{height}%"></i>
                  {/each}
                </div>
                <div class="km-foot">
                  <span><i class="km-dot"></i>Settled</span>
                  <span>42ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="frame phone">
          <span class="frame-head"><span>Phone 390</span><em class="ok">synced</em></span>
          <div class="kova mini">
            <div class="k-nav mini-nav">
              <span class="k-brand"><i class="k-mark"></i>KOVA</span>
              <span class="k-menu"><i></i><i></i></span>
            </div>

            <div class="mini-body">
              <h4>Modern finance for fast teams.</h4>
              <span class="k-cta full">Open account →</span>

              <div class="k-metric compact">
                <div class="km-top">
                  <span>Cashflow</span>
                  <em class="km-up">+18.4%</em>
                </div>
                <div class="km-row">
                  <strong class="km-val sm">$248,920</strong>
                  <div class="km-bars sm">
                    {#each SPARK_PHONE as height, index (index)}
                      <i class:hi={index >= 3} style:height="{height}%"></i>
                    {/each}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</article>

<style>
  .box {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 18px;
    min-height: 0;
    height: 100%;
    padding: 22px;
    border-radius: 16px;
    background: #111;
    font-family: var(--sx-font);
  }

  .card-head {
    display: grid;
    gap: 6px;
  }

  h3 {
    margin: 0;
    font-size: 24px;
    font-weight: 400;
    font-variation-settings: 'wght' 400;
    letter-spacing: -0.04em;
    line-height: 1.08;
    color: var(--site-ink);
  }

  .card-head p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.45;
    color: color-mix(in srgb, var(--site-ink) 65%, transparent);
  }

  .editor {
    display: grid;
    grid-template-rows: 38px minmax(0, 1fr);
    height: 500px;
    overflow: hidden;
    border-radius: 12px;
    background: #18181a;
  }

  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: #181818;
  }

  .tb-left,
  .tb-right {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .tb-side {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    color: rgba(255, 255, 255, 0.72);
  }

  .tb-side.on {
    background: rgba(255, 255, 255, 0.09);
    color: #fff;
  }

  .tb-logo {
    flex: none;
    border-radius: 4px;
  }

  .tb-url {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.07);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: rgba(255, 255, 255, 0.68);
    white-space: nowrap;
  }

  .live-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #30d158;
  }

  .tb-btn {
    display: none;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 9px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.85);
    font-size: 10.5px;
    font-weight: 500;
    white-space: nowrap;
  }

  .tb-btn.primary {
    display: inline-flex;
    background: #2f6bff;
    color: #fff;
  }

  .workspace {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
  }

  .chat {
    min-width: 0;
    min-height: 0;
    height: 100%;
  }

  .chat :global(.rui) {
    border-radius: 0;
    box-shadow: none;
  }

  .chat :global([data-testid='ai-panel']) {
    height: 100%;
    padding-bottom: 10px;
  }

  .chat :global([data-testid='ai-thread']) {
    padding-bottom: 10px;
  }

  .chat :global([data-testid='chat-footer']) {
    display: none;
  }

  .preview {
    display: none;
    align-content: center;
    gap: 14px;
    padding: 16px;
    overflow: hidden;
    border-left: 1px solid rgba(255, 255, 255, 0.08);
    background-color: #1c1c1e;
    background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px);
    background-size: 18px 18px;
  }

  .frame {
    display: grid;
    gap: 6px;
  }

  .frame-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    color: rgba(255, 255, 255, 0.56);
  }

  .ok {
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(47, 107, 255, 0.22);
    color: #8ab0ff;
    font-style: normal;
  }

  .kova {
    overflow: hidden;
    border-radius: 10px;
    background: #fcfcfd;
    color: #111318;
    text-align: left;
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.48);
  }

  .kova.mini {
    width: 198px;
  }

  .k-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid rgba(17, 19, 24, 0.07);
    font-size: 8.5px;
    color: rgba(17, 19, 24, 0.58);
  }

  .k-brand {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #111318;
  }

  .k-mark {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: linear-gradient(135deg, #2f6bff, #0ea5e9);
  }

  .k-links {
    display: flex;
    gap: 10px;
  }

  .k-login {
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(17, 19, 24, 0.06);
    color: #111318;
    font-weight: 500;
  }

  .k-hero {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 10px;
    align-items: center;
    padding: 13px 12px 14px;
  }

  .k-copy {
    display: grid;
    justify-items: start;
    gap: 6px;
  }

  .k-eyebrow {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 7.5px;
    letter-spacing: 0.08em;
    color: #2f6bff;
  }

  .kova h4 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.04;
    color: #111318;
  }

  .k-copy p {
    margin: 0;
    font-size: 9.5px;
    line-height: 1.35;
    color: rgba(17, 19, 24, 0.6);
  }

  .k-actions {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 3px;
  }

  .k-cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 6px 10px;
    border-radius: 999px;
    background: #2f6bff;
    color: #fff;
    font-size: 9.5px;
    font-weight: 600;
    white-space: nowrap;
  }

  .k-cta.full {
    width: 100%;
    padding: 6px 10px;
  }

  .k-ghost {
    padding: 5px 8px;
    border: 1px solid rgba(17, 19, 24, 0.14);
    border-radius: 999px;
    font-size: 9px;
    color: rgba(17, 19, 24, 0.68);
  }

  .k-metric {
    display: grid;
    gap: 6px;
    padding: 10px;
    border-radius: 9px;
    background: #12141a;
    color: #f5f7fb;
  }

  .k-metric.compact {
    padding: 8px 9px;
    gap: 4px;
  }

  .km-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 8px;
    color: rgba(245, 247, 251, 0.58);
  }

  .km-up {
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.18);
    color: #34d399;
    font-style: normal;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 7.5px;
  }

  .km-val {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
    color: #fff;
  }

  .km-val.sm {
    font-size: 13px;
  }

  .km-bars {
    display: flex;
    align-items: flex-end;
    gap: 3px;
    height: 30px;
  }

  .km-bars.sm {
    width: 48px;
    height: 18px;
  }

  .km-bars i {
    flex: 1;
    border-radius: 2px 2px 0 0;
    background: rgba(255, 255, 255, 0.18);
  }

  .km-bars i.hi {
    background: #2f6bff;
  }

  .km-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 5px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 7.5px;
    color: rgba(245, 247, 251, 0.5);
  }

  .km-foot span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .km-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #34d399;
  }

  .mini-nav {
    padding: 7px 10px;
  }

  .k-menu {
    display: grid;
    gap: 2.5px;
  }

  .k-menu i {
    width: 11px;
    height: 1.5px;
    border-radius: 999px;
    background: rgba(17, 19, 24, 0.55);
  }

  .mini-body {
    display: grid;
    gap: 8px;
    padding: 10px;
  }

  .mini-body h4 {
    font-size: 13px;
  }

  .km-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 8px;
  }

  @media (min-width: 560px) {
    .tb-btn {
      display: inline-flex;
    }

    .workspace {
      grid-template-columns: 276px minmax(0, 1fr);
    }

    .preview {
      display: grid;
    }
  }

  @media (min-width: 1100px) {
    .editor {
      min-height: 0;
      height: 100%;
    }

    .workspace {
      grid-template-columns: 310px minmax(0, 1fr);
    }
  }
</style>
