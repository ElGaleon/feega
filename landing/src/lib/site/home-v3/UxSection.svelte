<script lang="ts">
  import Scene from './Scene.svelte';
  import { ramp, reveal } from './ramps';
  import UxSwipeStack from './UxSwipeStack.svelte';
  import UxFlowScreen, { type FlowScreenKind } from './UxFlowScreen.svelte';
  import Cursor from './Cursor.svelte';

  const FLOW_MAP = '/site/hero/flows.webp';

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
</script>

<Scene id="ux" label="ux" height={450}>
  <div
    class="canvas"
    style="--track: {TRACK_W}px; --map-h: {MAP_H}px; --flow: {FLOW_P}; --zoom: {ZOOM_OUT}; --stuck: {STUCK_NOW}; --broken: {BROKEN_NOW}; --deck: {DECK_IN}; --s0: {SWIPE_ZERO}; --s1: {SWIPE_ONE}; --stop: {STUCK_SHARE}"
  >
    <header class="head flow-head">
      <h2>map every user and agent flow.</h2>
      <p>see every path through your app, watch where users get stuck, and catch broken flows automatically.</p>
    </header>

    <header class="head swipe-head">
      <h2>swipe through fixes in seconds.</h2>
      <p>every finding lands as a ready card — swipe right to apply, left to skip, or tweak in one click.</p>
    </header>

    <div class="overview-pill" aria-hidden="true">
      <i class="ov-dot"></i>
      <span>3 flows mapped</span>
      <em>desktop &amp; phone · 18 screens</em>
    </div>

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
    </div>

    <div class="scrim" aria-hidden="true"></div>

    <div class="swipe-stage">
      <UxSwipeStack />
    </div>
  </div>
</Scene>

<style>
  .canvas {
    --s-close: 0.52;
    --s-out: 0.155;
    --cur-s: calc(var(--s-close) + (var(--s-out) - var(--s-close)) * var(--zoom));
    --x-pan: calc(var(--flow) * (100vw - var(--track) * var(--s-close)));
    --x-center: calc((100vw - var(--track) * var(--s-out)) / 2);
    --tx: calc((1 - var(--zoom)) * var(--x-pan) + var(--zoom) * var(--x-center));
    --y-close: calc(56svh - 190px * var(--s-close));
    --y-out: calc(59svh - 565px * var(--s-out));
    --ty: calc((1 - var(--zoom)) * var(--y-close) + var(--zoom) * var(--y-out));
    position: absolute;
    inset: 0;
    overflow: hidden;
    background-color: #0b0b0b;
    background-image: radial-gradient(rgba(240, 238, 233, 0.1) 1.25px, transparent 1.25px);
    background-size: 28px 28px;
  }

  .head {
    position: absolute;
    top: 72px;
    left: var(--gutter);
    right: var(--gutter);
    z-index: 4;
    display: grid;
    gap: 8px;
    max-width: 56ch;
  }

  .flow-head {
    opacity: calc(1 - var(--deck));
    transform: translateY(calc(var(--deck) * -14px));
  }

  .swipe-head {
    margin-inline: auto;
    justify-items: center;
    text-align: center;
    max-width: 48ch;
    opacity: var(--deck);
    transform: translateY(calc((1 - var(--deck)) * 16px));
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

  .overview-pill {
    position: absolute;
    right: var(--gutter);
    bottom: 24px;
    z-index: 4;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 14px;
    border-radius: 999px;
    background: #161616;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 11px;
    color: var(--site-ink);
    opacity: calc(var(--zoom) * (1 - var(--deck)));
    transform: translateY(calc((1 - var(--zoom)) * 12px));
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

  .viewport {
    position: absolute;
    inset: 0;
    z-index: 1;
    overflow: hidden;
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

  .scrim {
    position: absolute;
    inset: 0;
    z-index: 2;
    background: rgba(10, 10, 12, 0.78);
    opacity: var(--deck);
    pointer-events: none;
  }

  .swipe-stage {
    position: absolute;
    inset: 180px 0 24px;
    z-index: 3;
    display: grid;
    place-items: center;
    opacity: var(--deck);
    transform: translateY(calc((1 - var(--deck)) * 48px)) scale(calc(0.94 + var(--deck) * 0.06));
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
    .canvas {
      --s-close: 0.8;
      --s-out: 0.36;
      --y-close: calc(58svh - 190px * var(--s-close));
      --y-out: calc(59svh - 565px * var(--s-out));
    }

    .head {
      top: 84px;
      gap: 10px;
    }

    .head h2 {
      font-size: clamp(32px, 3.4vw, 44px);
    }

    .head p {
      font-size: 17px;
    }

    .swipe-stage {
      inset: 196px 0 32px;
    }
  }

  @media (min-width: 1360px) {
    .canvas {
      --s-out: 0.44;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .canvas {
      --p: 0.48;
    }
  }
</style>
