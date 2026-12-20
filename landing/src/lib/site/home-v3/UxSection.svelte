<script lang="ts">
  import { onMount } from 'svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import RotateCw from '@lucide/svelte/icons/rotate-cw';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import Play from '@lucide/svelte/icons/play';
  import Mic from '@lucide/svelte/icons/mic';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Undo2 from '@lucide/svelte/icons/undo-2';
  import Redo2 from '@lucide/svelte/icons/redo-2';
  import Ellipsis from '@lucide/svelte/icons/ellipsis';
  import ModeRail from '../../../../../inspect/src/webview/ModeRail.svelte';
  import AgentRail from '../../../../../inspect/src/webview/AgentRail.svelte';
  import ConnectorsButton from '../../../../../inspect/src/webview/ConnectorsButton.svelte';
  import ServerPopover from '../../../../../inspect/src/webview/ServerPopover.svelte';
  import BadgesToggle from '../../../../../inspect/src/webview/BadgesToggle.svelte';
  import ChecksMenu from '../../../../../inspect/src/webview/ChecksMenu.svelte';
  import PageAddress from '../../../../../inspect/src/webview/PageAddress.svelte';
  import PageMenu from '../../../../../inspect/src/webview/PageMenu.svelte';
  import PeerAvatars from '../../../../../inspect/src/webview/PeerAvatars.svelte';
  import ShareMenu from '../../../../../inspect/src/webview/ShareMenu.svelte';
  import PublishButton from '../../../../../inspect/src/webview/PublishButton.svelte';
  import SideToggle from '../../../../../inspect/src/webview/SideToggle.svelte';
  import ModeSwitch from '../../../../../inspect/src/webview/ModeSwitch.svelte';
  import { selfAvatar } from '../../../../../inspect/src/webview/avatars';
  import { SwitchMode } from '../../../../../inspect/src/webview/editor-mode';
  import { ShareItem } from '../../../../../inspect/src/webview/share-menu';
  import { NO_PUBLISH } from '../../../../../inspect/src/webview/publish-button';
  import { Side } from '../../../../../inspect/src/webview/side-toggle';
  import { BadgeVisibility } from '../../../../../inspect/src/webview/problem-pins';
  import { PageStateChoice } from '../../../../../inspect/src/webview/page-states';
  import { Mode, ServerState } from '../../../../../inspect/src/messages';
  import { EDITOR_CLASS, EDITOR_CSS } from './hero/editor-theme';
  import Scene from './Scene.svelte';
  import { ramp, reveal } from './ramps';
  import UxSwipeStack from './UxSwipeStack.svelte';
  import UxFlowScreen, { type FlowScreenKind } from './UxFlowScreen.svelte';
  import Cursor from './Cursor.svelte';

  const FLOW_MAP = '/site/hero/flows.webp';
  const NOOP = () => undefined;

  const RAIL_AGENTS = {
    defs: [
      { slug: 'feega', name: 'Designer', role: 'designer', provider: 'agent', instructions: '' },
      { slug: 'ux-agent', name: 'UX', role: 'ux', provider: 'agent', instructions: '' },
      { slug: 'qa-agent', name: 'QA', role: 'qa', provider: 'agent', instructions: '' }
    ],
    chats: [],
    unread: {},
    needsReply: null,
    current: 'ux-agent'
  };

  const PEERS = [
    { userId: 'sofia', name: 'Sofia Conti', role: 'editor' as const },
    { userId: 'marco', name: 'Marco Ferri', role: 'viewer' as const }
  ];

  type SpriteScreen = {
    mode: 'sprite';
    name: string;
    size: number;
    x: number;
    y: number;
    phone?: false;
  };

  type CustomScreen = {
    mode: 'custom';
    name: string;
    kind: FlowScreenKind;
    phone?: boolean;
  };

  type FlowScreen = SpriteScreen | CustomScreen;

  type FlowRow = {
    id: string;
    code: string;
    label: string;
    status: string;
    tone: 'orange' | 'blue';
    color: string;
    rowY: number;
    tagY: number;
    screens: readonly FlowScreen[];
    stuckIndex?: number;
    stuckNote?: string;
    brokenIndex?: number;
    brokenNote?: string;
    okIndex?: number;
    okNote?: string;
  };

  const FLOWS: readonly FlowRow[] = [
    {
      id: 'download',
      code: '01',
      label: 'acquisition & download · desktop',
      status: '2 issues',
      tone: 'orange',
      color: '#2f6bff',
      rowY: 190,
      tagY: 12,
      screens: [
        { mode: 'sprite', name: '/agencies', size: 505.3, x: 21.1, y: 20.1 },
        { mode: 'sprite', name: '/pricing', size: 504.2, x: 51.9, y: 20.1 },
        { mode: 'sprite', name: '/download', size: 504.2, x: 51.9, y: 52.6 },
        { mode: 'sprite', name: '/thanks', size: 505.3, x: 21.1, y: 52.6 },
        { mode: 'sprite', name: '/changelog', size: 505.3, x: 82.8, y: 52.6 },
        { mode: 'sprite', name: '/templates', size: 504.2, x: 51.9, y: 85.2 }
      ],
      stuckIndex: 2,
      stuckNote: "stuck. can't find the download button.",
      brokenIndex: 4,
      brokenNote: 'broken. the page throws an error.'
    },
    {
      id: 'mobile-checkout',
      code: '02',
      label: 'mobile onboarding & checkout · phone',
      status: '6 / 6 passing',
      tone: 'blue',
      color: '#2f6bff',
      rowY: 560,
      tagY: 356,
      screens: [
        { mode: 'custom', name: '/welcome', kind: 'welcome', phone: true },
        { mode: 'custom', name: '/workspace', kind: 'workspace', phone: true },
        { mode: 'custom', name: '/plan', kind: 'plan', phone: true },
        { mode: 'custom', name: '/checkout', kind: 'checkout', phone: true },
        { mode: 'custom', name: '/invite', kind: 'invite', phone: true },
        { mode: 'custom', name: '/ready', kind: 'ready', phone: true }
      ],
      okIndex: 5,
      okNote: 'verified. checkout completes in 18s.'
    },
    {
      id: 'self-host',
      code: '03',
      label: 'self-host & relay setup · desktop + phone',
      status: '1 drop-off',
      tone: 'orange',
      color: '#ff5100',
      rowY: 945,
      tagY: 746,
      screens: [
        { mode: 'custom', name: '/cli-init', kind: 'cli-init' },
        { mode: 'custom', name: '/providers', kind: 'providers' },
        { mode: 'custom', name: '/relay-env', kind: 'relay-env' },
        { mode: 'custom', name: '/connect-apps', kind: 'connect-apps' },
        { mode: 'custom', name: '/mobile-preview', kind: 'mobile-preview', phone: true },
        { mode: 'custom', name: '/pr-shipped', kind: 'pr-shipped' }
      ],
      brokenIndex: 2,
      brokenNote: 'drop-off. 41% exit on env setup.'
    }
  ];

  const DESKTOP_W = 320;
  const DESKTOP_H = 186;
  const PHONE_W = 148;
  const PHONE_H = 234;
  const STEP_X = 380;
  const FIRST_X = 80;
  const WOBBLE = 16;
  const SCREEN_COUNT = 6;
  const TRACK_W = FIRST_X * 2 + DESKTOP_W + (SCREEN_COUNT - 1) * STEP_X;
  const MAP_H = 1130;
  const STUCK_SHARE = `${(2 / (SCREEN_COUNT - 1)) * 100}%`;

  const centre = (row: FlowRow, screenIndex: number, rowIndex: number) => ({
    x: FIRST_X + DESKTOP_W / 2 + screenIndex * STEP_X,
    y: row.rowY + ((screenIndex + rowIndex) % 2 ? WOBBLE : -WOBBLE)
  });

  const boxOf = (row: FlowRow, screen: FlowScreen, screenIndex: number, rowIndex: number) => {
    const pt = centre(row, screenIndex, rowIndex);
    const width = screen.phone ? PHONE_W : DESKTOP_W;
    const height = screen.phone ? PHONE_H : DESKTOP_H;

    return { left: pt.x - width / 2, top: pt.y - height / 2, width, height };
  };

  const PATHS = FLOWS.map((row, rowIndex) =>
    row.screens.map((_, i) => `${i === 0 ? 'M' : 'L'} ${centre(row, i, rowIndex).x} ${centre(row, i, rowIndex).y}`).join(' ')
  );

  const FLOW_P = reveal(0, 0.48);
  const ZOOM_OUT = reveal(0.06, 0.42);
  const STUCK_NOW = ramp(0.1, 16);
  const BROKEN_NOW = ramp(0.22, 16);
  const DECK_IN = reveal(0.55, 0.08);
  const SWIPE_ZERO = reveal(0.67, 0.11);
  const SWIPE_ONE = reveal(0.81, 0.11);

  let mounted = $state(false);

  onMount(() => {
    mounted = true;
  });
</script>

<svelte:head>{@html `<style data-feega-editor-css>${EDITOR_CSS}</style>`}</svelte:head>

<Scene id="ux" label="ux" height={450}>
  <div
    class="stage-wrap"
    style="--track: {TRACK_W}px; --map-h: {MAP_H}px; --flow: {FLOW_P}; --zoom: {ZOOM_OUT}; --stuck: {STUCK_NOW}; --broken: {BROKEN_NOW}; --deck: {DECK_IN}; --s0: {SWIPE_ZERO}; --s1: {SWIPE_ONE}; --stop: {STUCK_SHARE}"
  >
    <div class="heads">
      <header class="head flow-head">
        <h2>map every user and agent flow.</h2>
        <p>see every path through your app, watch where users get stuck, and catch broken flows automatically.</p>
      </header>

      <header class="head swipe-head">
        <h2>swipe through fixes in seconds.</h2>
        <p>every finding lands as a ready card — swipe right to apply, left to skip, or tweak in one click.</p>
      </header>
    </div>

    <div class="window">
      <div class="titlebar" aria-hidden="true">
        <i class="r"></i><i class="y"></i><i class="g"></i>
        <span class="win-title">feega — flows</span>
      </div>

      <div class="{EDITOR_CLASS} editor">
        <div class="rail-wrap" inert aria-hidden="true">
          {#if mounted}
            <ModeRail mode={SwitchMode.Flows} onmode={NOOP}>
              {#snippet agents()}
                <AgentRail {...RAIL_AGENTS} onpick={NOOP} onedit={NOOP} onchat={NOOP} onpin={NOOP} onnew={NOOP} onall={NOOP} />
              {/snippet}
              {#snippet top()}<img src="/site/favicon.svg" alt="" width="20" height="20" />{/snippet}
              <ConnectorsButton />
            </ModeRail>
          {/if}
        </div>

        <main class="shell">
          <header class="toolbar" inert aria-hidden="true">
            {#if mounted}
              <div class="tb-left">
                <SideToggle side={Side.Left} on={false} title="Agents" label="Toggle sidebar" testid="ux-left-toggle" onclick={NOOP} />
              </div>

              <div class="tb-center">
                <div class="nav-btns">
                  <button type="button" class="tb-ico" disabled aria-label="Back"><ArrowLeft size={14} /></button>
                  <button type="button" class="tb-ico" disabled aria-label="Forward"><ArrowRight size={14} /></button>
                  <button type="button" class="tb-ico" aria-label="Reload"><RotateCw size={13} /></button>
                </div>
                <div class="address">
                  <ServerPopover state={ServerState.Running} reason="" info={null} onaction={NOOP} onopen={NOOP} />
                  <BadgesToggle visibility={BadgeVisibility.Shown} ontoggle={NOOP} />
                  <ChecksMenu findings={[]} onshow={NOOP}>{#snippet seo()}{/snippet}</ChecksMenu>
                  <PageAddress bar={null} address="/flows" path="/flows" onopen={NOOP} onadd={NOOP} />
                  <PageMenu pageState={PageStateChoice.Default} proposals={[]} variantView={null} onstate={NOOP} onreview={NOOP} onproposalopen={NOOP} onproposalaccept={NOOP} onproposaldiscard={NOOP} onvariantuse={NOOP} onvariantnew={NOOP} onvariantapply={NOOP} onvariantdiscard={NOOP} onvariantshare={NOOP} onvariantsave={NOOP} />
                  <button type="button" class="open-ext" aria-label="Open in browser"><ExternalLink size={12} /></button>
                </div>
              </div>

              <div class="tb-right">
                <span class="peers-wrap"><PeerAvatars peers={PEERS} me={selfAvatar('you@feega.app')} onjump={NOOP} /></span>
                <button type="button" class="tb-play" aria-label="Play"><Play size={13} /></button>
                <span class="share-wrap"><ShareMenu items={[ShareItem.Share]} onpick={NOOP} /></span>
                <PublishButton publish={NO_PUBLISH} oninfo={NOOP} ondeploy={async () => undefined} onagent={NOOP} oncopy={NOOP} onopen={NOOP} />
                <SideToggle side={Side.Right} on={false} title="Sidebar" testid="ux-right-toggle" onclick={NOOP} />
              </div>
            {/if}
          </header>

          <div class="viewport">
            <div class="world">
              <svg class="lines" viewBox="0 0 {TRACK_W} {MAP_H}" width={TRACK_W} height={MAP_H} aria-hidden="true">
                {#each FLOWS as flow, rowIndex (flow.id)}
                  <path
                    class="flow-path"
                    class:secondary={rowIndex > 0}
                    d={PATHS[rowIndex]}
                    fill="none"
                    stroke={flow.color}
                    stroke-width="2.2"
                    stroke-dasharray="7 8"
                  />
                {/each}
              </svg>

              {#each FLOWS as flow, rowIndex (flow.id)}
                <div class="flow-row" class:secondary={rowIndex > 0}>
                  <div class="row-tag" style="left: {FIRST_X}px; top: {flow.tagY}px">
                    <span class="row-code">{flow.code}</span>
                    <span class="row-name">{flow.label}</span>
                    <span class="row-status {flow.tone}">{flow.status}</span>
                  </div>

                  {#each flow.screens as screen, i (`${flow.id}-${screen.name}`)}
                    {@const box = boxOf(flow, screen, i, rowIndex)}
                    {@const isStuck = i === flow.stuckIndex}
                    {@const isBroken = i === flow.brokenIndex}
                    {@const isOk = i === flow.okIndex}
                    <figure
                      class="screen"
                      class:phone-frame={screen.phone}
                      class:stuck={isStuck}
                      class:broken={isBroken}
                      class:ok={isOk}
                      style="left: {box.left}px; top: {box.top}px; width: {box.width}px; height: {box.height}px;{screen.mode === 'sprite' ? ` background-image: url(${FLOW_MAP}); background-size: ${screen.size}%; background-position: ${screen.x}% ${screen.y}%` : ''}"
                      role="img"
                      aria-label="the {screen.name} screen in {flow.label}"
                    >
                      <figcaption>{screen.name}</figcaption>
                      {#if screen.mode === 'custom'}
                        <UxFlowScreen kind={screen.kind} phone={Boolean(screen.phone)} />
                      {/if}
                      {#if isStuck && flow.stuckNote}
                        <span class="note">{flow.stuckNote}</span>
                      {/if}
                      {#if isBroken && flow.brokenNote}
                        <span class="note broken-note">{flow.brokenNote}</span>
                      {/if}
                      {#if isOk && flow.okNote}
                        <span class="note ok-note">{flow.okNote}</span>
                      {/if}
                    </figure>
                  {/each}

                  {#if rowIndex === 0}
                    <span class="walker lost" style="--path: path('{PATHS[0]}')"><Cursor name="ux agent" seed="feega" color="#ff5100" /></span>
                    <span class="walker found" style="--path: path('{PATHS[0]}')"><Cursor name="qa agent" seed="qa-agent" color="#2f6bff" /></span>
                  {:else if rowIndex === 1}
                    <span class="walker mid" style="--path: path('{PATHS[1]}')"><Cursor name="growth agent" seed="growth-agent" color="#2f6bff" /></span>
                  {:else}
                    <span class="walker low" style="--path: path('{PATHS[2]}')"><Cursor name="perf agent" seed="perf-agent" color="#ff5100" /></span>
                  {/if}
                </div>
              {/each}
            </div>

            <div class="overview-pill" aria-hidden="true">
              <i class="ov-dot"></i>
              <span>3 flows mapped</span>
              <em>desktop &amp; phone · 18 screens</em>
            </div>

            <footer class="strip" inert aria-hidden="true">
              <span class="pill accent"><Mic size={11} />Talk</span>
              <span class="pill"><Sparkles size={11} />Ask</span>
              <span class="sep"></span>
              {#if mounted}
                <ModeSwitch mode={Mode.Design} onmode={NOOP} />
              {/if}
              <span class="sep"></span>
              <span class="ico"><Undo2 size={11} /></span>
              <span class="ico"><Redo2 size={11} /></span>
              <span class="ico"><Ellipsis size={11} /></span>
            </footer>

            <div class="scrim" aria-hidden="true"></div>

            <div class="swipe-stage">
              <UxSwipeStack />
            </div>
          </div>
        </main>
      </div>
    </div>
  </div>
</Scene>

<style>
  .stage-wrap {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 18px;
    padding: 68px 10px 14px;
    box-sizing: border-box;
    overflow: hidden;
    background: #000;
  }

  .heads {
    position: relative;
    display: grid;
    width: min(100% - 16px, var(--site-max));
    margin: 0 auto;
    z-index: 4;
  }

  .head {
    grid-area: 1 / 1;
    display: grid;
    gap: 8px;
    max-width: 56ch;
  }

  .flow-head {
    opacity: calc(1 - var(--deck));
    transform: translateY(calc(var(--deck) * -12px));
  }

  .swipe-head {
    margin-inline: auto;
    justify-items: center;
    text-align: center;
    max-width: 48ch;
    opacity: var(--deck);
    transform: translateY(calc((1 - var(--deck)) * 14px));
    pointer-events: none;
  }

  .head h2 {
    margin: 0;
    font-weight: 400;
    font-variation-settings: 'wght' 400;
    letter-spacing: -0.04em;
    line-height: 1.04;
    font-size: 26px;
    color: var(--site-ink);
    text-wrap: balance;
  }

  .head p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.45;
    letter-spacing: -0.01em;
    color: color-mix(in srgb, var(--site-ink) 65%, transparent);
  }

  .window {
    display: grid;
    grid-template-rows: 26px minmax(0, 1fr);
    min-height: 0;
    width: 100%;
    overflow: hidden;
    border-radius: 14px;
    background: #181818;
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.72);
  }

  .titlebar {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 11px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    background: #222;
  }

  .titlebar i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
  }

  .r {
    background: #ff5f57;
  }

  .y {
    background: #febc2e;
  }

  .g {
    background: #28c840;
  }

  .win-title {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: rgba(255, 255, 255, 0.42);
  }

  .editor {
    --topbar-control-h: 28px;
    --topbar-seg-pad: 2px;
    display: flex;
    min-height: 0;
    overflow: hidden;
    background: var(--vscode-editor-background);
    color: var(--ui-text);
    font-family: var(--vscode-font-family);
    font-size: var(--ui-text-md);
  }

  .rail-wrap {
    display: none;
    flex: none;
  }

  .shell {
    display: grid;
    flex: 1;
    min-width: 0;
    min-height: 0;
    grid-template-rows: 46px minmax(0, 1fr);
  }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 0 10px;
    border-bottom: 1px solid var(--ui-divider);
    background: var(--ui-panel);
  }

  .tb-left,
  .tb-center,
  .tb-right {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .tb-left {
    flex: none;
  }

  .tb-center {
    flex: 1 1 auto;
    max-width: 520px;
  }

  .tb-right {
    flex: none;
  }

  .nav-btns {
    display: none;
    align-items: center;
  }

  .tb-ico,
  .toolbar :global(.side-toggle) {
    display: grid;
    place-items: center;
    width: 26px;
    height: var(--topbar-control-h);
    flex: none;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: var(--ui-text-2);
  }

  .tb-ico:disabled {
    opacity: 0.35;
  }

  .address {
    display: flex;
    flex: 1 1 160px;
    align-items: center;
    gap: 4px;
    min-width: 96px;
    height: var(--topbar-control-h);
    padding: 0 8px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-input);
  }

  .open-ext {
    display: grid;
    place-items: center;
    margin-left: auto;
    width: 22px;
    height: 22px;
    border: 0;
    background: none;
    color: var(--ui-text-3);
  }

  .tb-play {
    display: none;
    align-items: center;
    justify-content: center;
    width: var(--topbar-control-h);
    height: var(--topbar-control-h);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-input);
    color: var(--ui-text);
  }

  .peers-wrap,
  .share-wrap {
    display: none;
  }

  .tb-right :global(.review-trigger) {
    height: var(--topbar-control-h);
    flex: none;
    padding: 0 12px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-accent);
    color: #fff;
    font: inherit;
    font-size: 12px;
    font-weight: 500;
  }

  .viewport {
    --s-close: 0.5;
    --s-out: 0.148;
    --cur-s: calc(var(--s-close) + (var(--s-out) - var(--s-close)) * var(--zoom));
    --x-pan: calc(var(--flow) * (100cqw - var(--track) * var(--s-close)));
    --x-center: calc((100cqw - var(--track) * var(--s-out)) / 2);
    --tx: calc((1 - var(--zoom)) * var(--x-pan) + var(--zoom) * var(--x-center));
    --y-close: calc(48cqh - 190px * var(--s-close));
    --y-out: calc(48cqh - 565px * var(--s-out));
    --ty: calc((1 - var(--zoom)) * var(--y-close) + var(--zoom) * var(--y-out));
    position: relative;
    min-height: 0;
    overflow: hidden;
    container-type: size;
    background-color: var(--ui-canvas-bg, #1c1c1e);
    background-image: radial-gradient(var(--ui-canvas-dot, rgba(255, 255, 255, 0.12)) 1.2px, transparent 1.2px);
    background-size: 22px 22px;
  }

  .world {
    position: relative;
    width: var(--track);
    height: var(--map-h);
    transform-origin: 0 0;
    transform: translate3d(var(--tx), var(--ty), 0) scale(var(--cur-s));
    will-change: transform;
  }

  .lines {
    position: absolute;
    inset: 0;
    overflow: visible;
  }

  .flow-path {
    opacity: 0.72;
  }

  .flow-path.secondary,
  .flow-row.secondary {
    opacity: calc(0.24 + 0.76 * var(--zoom));
  }

  .row-tag {
    position: absolute;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 5px 12px 5px 8px;
    border-radius: 999px;
    background: #161616;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 12px;
    color: var(--site-ink);
    white-space: nowrap;
  }

  .row-code {
    padding: 2px 7px;
    border-radius: 999px;
    background: #242424;
    color: color-mix(in srgb, var(--site-ink) 72%, transparent);
    font-size: 11px;
  }

  .row-name {
    font-family: var(--sx-font);
    font-size: 13.5px;
    letter-spacing: -0.02em;
  }

  .row-status {
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
  }

  .row-status.orange {
    background: rgba(255, 81, 0, 0.18);
    color: #ff7a45;
  }

  .row-status.blue {
    background: rgba(47, 107, 255, 0.2);
    color: #8ab0ff;
  }

  .screen {
    position: absolute;
    margin: 0;
    border-radius: 12px;
    border: 2px solid transparent;
    background-repeat: no-repeat;
    background-color: #141416;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  }

  .screen.phone-frame {
    border-radius: 22px;
    box-shadow: 0 24px 56px rgba(0, 0, 0, 0.65);
  }

  figcaption {
    position: absolute;
    left: 0;
    top: -26px;
    font-family: 'Fragment Mono', monospace;
    font-size: 12.5px;
    letter-spacing: 0.01em;
    color: color-mix(in srgb, var(--site-ink) 64%, transparent);
    white-space: nowrap;
  }

  .broken {
    border-color: color-mix(in srgb, #ff5100 calc(var(--broken) * 100%), transparent);
  }

  .broken figcaption {
    color: color-mix(in srgb, #ff5100 calc(var(--broken) * 100%), color-mix(in srgb, var(--site-ink) 64%, transparent));
  }

  .stuck {
    border-color: color-mix(in srgb, #ff5100 calc(var(--stuck) * 100%), transparent);
  }

  .stuck figcaption {
    color: color-mix(in srgb, #ff5100 calc(var(--stuck) * 100%), color-mix(in srgb, var(--site-ink) 64%, transparent));
  }

  .ok {
    border-color: color-mix(in srgb, #2f6bff calc(var(--zoom) * 100%), transparent);
  }

  .note {
    position: absolute;
    left: 0;
    top: calc(100% + 12px);
    padding: 6px 13px;
    border-radius: 999px;
    background: #ff5100;
    color: #fff;
    font-family: var(--sx-font);
    font-size: 13.5px;
    font-weight: 500;
    letter-spacing: -0.01em;
    white-space: nowrap;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
    opacity: var(--stuck);
    transform: translateY(calc((1 - var(--stuck)) * 10px));
  }

  .broken-note {
    opacity: var(--broken);
    transform: translateY(calc((1 - var(--broken)) * 10px));
  }

  .ok-note {
    background: #2f6bff;
    opacity: var(--zoom);
    transform: translateY(calc((1 - var(--zoom)) * 10px));
  }

  .overview-pill {
    position: absolute;
    right: 14px;
    top: 14px;
    z-index: 4;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 999px;
    background: rgba(20, 20, 22, 0.9);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: var(--site-ink);
    opacity: calc(var(--zoom) * (1 - var(--deck)));
    transform: translateY(calc((1 - var(--zoom)) * -8px));
    pointer-events: none;
  }

  .ov-dot {
    width: 6px;
    height: 6px;
    border-radius: 2px;
    background: #ff5100;
  }

  .overview-pill em {
    font-style: normal;
    color: color-mix(in srgb, var(--site-ink) 56%, transparent);
  }

  .strip {
    --mode-segment: 24px;
    --mode-height: 24px;
    position: absolute;
    left: 50%;
    bottom: 12px;
    z-index: 4;
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 20px);
    padding: 3px 5px;
    border: 1px solid var(--ui-divider);
    border-radius: 999px;
    background: var(--ui-panel);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
    transform: translateX(-50%);
    opacity: calc(1 - var(--deck));
    pointer-events: none;
  }

  .strip :global(.track button span),
  .strip :global(.track .thumb) {
    display: none;
  }

  .strip :global(.track) {
    padding: 0;
    gap: 2px;
    background: none;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    background: var(--ui-input);
    color: var(--ui-text);
    font-size: 10.5px;
    font-weight: 500;
  }

  .pill.accent {
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  .sep {
    width: 1px;
    height: 14px;
    background: var(--ui-divider);
  }

  .ico {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    color: var(--ui-text-3);
  }

  .scrim {
    position: absolute;
    inset: 0;
    z-index: 5;
    background: rgba(10, 10, 12, 0.78);
    opacity: var(--deck);
    pointer-events: none;
  }

  .swipe-stage {
    position: absolute;
    inset: 16px 0;
    z-index: 6;
    display: grid;
    place-items: center;
    opacity: var(--deck);
    transform: translateY(calc((1 - var(--deck)) * 36px)) scale(calc(0.94 + var(--deck) * 0.06));
    pointer-events: none;
  }

  .walker {
    position: absolute;
    left: 0;
    top: 0;
    width: 22px;
    height: 26px;
    offset-path: var(--path);
    offset-rotate: 0deg;
    offset-anchor: 0 0;
  }

  .found {
    offset-distance: clamp(0%, calc(var(--flow) * 108% - 4%), 100%);
  }

  .lost {
    offset-distance: clamp(0%, calc(var(--flow) * 108% - 8%), var(--stop));
  }

  .mid {
    offset-distance: clamp(0%, calc(var(--flow) * 96%), 96%);
  }

  .low {
    offset-distance: clamp(0%, calc(var(--flow) * 44%), 42%);
  }

  @media (min-width: 900px) {
    .stage-wrap {
      gap: 24px;
      padding: 78px 12px 14px;
    }

    .head {
      gap: 10px;
    }

    .head h2 {
      font-size: clamp(32px, 3.4vw, 44px);
    }

    .head p {
      font-size: 17px;
    }

    .rail-wrap {
      display: flex;
    }

    .nav-btns,
    .peers-wrap,
    .share-wrap,
    .tb-play {
      display: inline-flex;
    }

    .viewport {
      --s-close: 0.76;
      --s-out: 0.36;
      --y-close: calc(48cqh - 190px * var(--s-close));
      --y-out: calc(47cqh - 565px * var(--s-out));
    }
  }

  @media (min-width: 1360px) {
    .viewport {
      --s-out: 0.43;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .stage-wrap {
      --p: 0.48;
    }
  }
</style>
