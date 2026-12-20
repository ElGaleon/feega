<script lang="ts">
  import Scene from './Scene.svelte';
  import Backdrop from './Backdrop.svelte';
  import { Scene as PixelScene } from '../home/dither';
  import { ramp, reveal } from './ramps';
  import UxSwipeStack from './UxSwipeStack.svelte';
  import Cursor from './Cursor.svelte';

  const FLOW_MAP = '/site/hero/flows.webp';

  type Screen = { name: string; size: number; x: number; y: number };

  const SCREENS: readonly Screen[] = [
    { name: '/agencies', size: 505.3, x: 21.1, y: 20.1 },
    { name: '/pricing', size: 504.2, x: 51.9, y: 20.1 },
    { name: '/download', size: 504.2, x: 51.9, y: 52.6 },
    { name: '/thanks', size: 505.3, x: 21.1, y: 52.6 },
    { name: '/changelog', size: 505.3, x: 82.8, y: 52.6 },
    { name: '/templates', size: 504.2, x: 51.9, y: 85.2 }
  ];

  const STUCK_INDEX = 2;
  const BROKEN_INDEX = 4;
  const STEP_X = 380;
  const CARD_W = 320;
  const CARD_H = 200;
  const FIRST_X = 80;
  const MID_Y = 280;
  const WOBBLE = 30;

  const centre = (i: number) => ({ x: FIRST_X + CARD_W / 2 + i * STEP_X, y: MID_Y + (i % 2 ? WOBBLE : -WOBBLE) });

  const PATH = SCREENS.map((_, i) => `${i === 0 ? 'M' : 'L'} ${centre(i).x} ${centre(i).y}`).join(' ');
  const TRACK_W = FIRST_X * 2 + CARD_W + (SCREENS.length - 1) * STEP_X;
  const STUCK_SHARE = `${(STUCK_INDEX / (SCREENS.length - 1)) * 100}%`;
  const FLOW_P = reveal(0, 0.52);
  const STUCK_NOW = ramp(0.18, 16);
  const BROKEN_NOW = ramp(0.35, 16);
  const DECK_IN = reveal(0.46, 0.08);
  const SWIPE_ZERO = reveal(0.61, 0.12);
  const SWIPE_ONE = reveal(0.77, 0.12);
</script>

<Scene id="ux" label="ux" height={460}>
  <div class="canvas" style="--track: {TRACK_W}px; --flow: {FLOW_P}; --stuck: {STUCK_NOW}; --broken: {BROKEN_NOW}; --deck: {DECK_IN}; --s0: {SWIPE_ZERO}; --s1: {SWIPE_ONE}; --stop: {STUCK_SHARE}">
    <div class="pixel-bg" aria-hidden="true"><Backdrop scene={PixelScene.Trail} /></div>

    <header class="head flow-head">
      <h2>see where users get stuck, and where the app breaks.</h2>
      <p>ai agents walk your real flows like customers, flag friction, and queue ready-to-apply fixes.</p>
    </header>

    <header class="head swipe-head">
      <h2>swipe through fixes in seconds.</h2>
      <p>every finding lands as a ready card — swipe right to apply, left to skip, or tweak in one click.</p>
    </header>

    <div class="frame">
      <div class="track">
        <svg class="lines" viewBox="0 0 {TRACK_W} 560" width={TRACK_W} height="560" aria-hidden="true">
          <path d={PATH} fill="none" stroke="#2f6bff" stroke-width="2" stroke-dasharray="6 8" />
        </svg>

        {#each SCREENS as screen, i (screen.name)}
          <figure
            class="screen"
            class:stuck={i === STUCK_INDEX}
            class:broken={i === BROKEN_INDEX}
            style="left: {FIRST_X + i * STEP_X}px; top: {centre(i).y - CARD_H / 2}px; background-image: url({FLOW_MAP}); background-size: {screen.size}%; background-position: {screen.x}% {screen.y}%"
            role="img"
            aria-label="the {screen.name} screen"
          >
            <figcaption>{screen.name}</figcaption>
            {#if i === STUCK_INDEX}
              <span class="note">stuck. can't find the download button.</span>
            {/if}
            {#if i === BROKEN_INDEX}
              <span class="note broken-note">broken. the page throws an error.</span>
            {/if}
          </figure>
        {/each}

        <span class="walker lost" style="--path: path('{PATH}')"><Cursor name="ux agent" seed="feega" color="#ff5100" /></span>
        <span class="walker found" style="--path: path('{PATH}')"><Cursor name="qa agent" seed="qa-agent" color="#2f6bff" /></span>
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
    --s: 0.56;
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    background-color: #121215;
    background-image: radial-gradient(rgba(255, 255, 255, 0.09) 1.25px, transparent 1.25px);
    background-size: 28px 28px;
  }

  .pixel-bg {
    position: absolute;
    inset: 0;
    opacity: 0.22;
    pointer-events: none;
    mask-image: linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.6) 35%, rgba(0, 0, 0, 0.6) 70%, transparent 100%);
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
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.06;
    font-size: 24px;
    color: #fff;
    text-wrap: balance;
  }

  .head p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.45;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.58);
  }

  .frame {
    position: relative;
    z-index: 1;
    width: 100%;
    height: calc(560px * var(--s));
    margin-top: 24px;
    overflow: visible;
  }

  .track {
    position: relative;
    width: var(--track);
    height: 560px;
    transform-origin: 0 0;
    transform: translateX(calc(var(--flow) * (100vw - var(--track) * var(--s)))) scale(var(--s));
  }

  .lines {
    position: absolute;
    inset: 0;
    opacity: 0.72;
  }

  .screen {
    position: absolute;
    width: 320px;
    height: 200px;
    margin: 0;
    border-radius: 12px;
    border: 1.5px solid rgba(255, 255, 255, 0.14);
    background-repeat: no-repeat;
    background-color: #141416;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  }

  figcaption {
    position: absolute;
    left: 0;
    top: -30px;
    font-family: 'Fragment Mono', monospace;
    font-size: 13.5px;
    letter-spacing: 0.01em;
    color: rgba(255, 255, 255, 0.62);
  }

  .broken {
    border-color: color-mix(in srgb, #ff4000 calc(var(--broken) * 100%), rgba(255, 255, 255, 0.14));
  }

  .broken figcaption {
    color: color-mix(in srgb, #ff5100 calc(var(--broken) * 100%), rgba(255, 255, 255, 0.62));
  }

  .stuck {
    border-color: color-mix(in srgb, #ff4000 calc(var(--stuck) * 100%), rgba(255, 255, 255, 0.14));
  }

  .stuck figcaption {
    color: color-mix(in srgb, #ff5100 calc(var(--stuck) * 100%), rgba(255, 255, 255, 0.62));
  }

  .note {
    position: absolute;
    left: 0;
    top: calc(100% + 14px);
    padding: 7px 14px;
    border-radius: 999px;
    background: #ff4000;
    color: #fff;
    font-family: var(--sx-font);
    font-size: 14px;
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

  .scrim {
    position: absolute;
    inset: 0;
    z-index: 2;
    background: rgba(10, 10, 12, 0.76);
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
    offset-distance: clamp(0%, calc(var(--flow) * 110% - 4%), 100%);
  }

  .lost {
    offset-distance: clamp(0%, calc(var(--flow) * 110% - 8%), var(--stop));
  }

  @media (min-width: 900px) {
    .canvas {
      --s: 0.84;
    }

    .head {
      top: 84px;
      gap: 10px;
    }

    .head h2 {
      font-size: clamp(28px, 3vw, 38px);
    }

    .head p {
      font-size: 17px;
    }

    .frame {
      margin-top: 32px;
    }

    .swipe-stage {
      inset: 196px 0 32px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .canvas {
      --p: 0.56;
    }
  }
</style>
