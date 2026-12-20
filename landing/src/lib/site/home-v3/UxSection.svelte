<script lang="ts">
  import { onMount } from 'svelte';
  import Scene from './Scene.svelte';
  import { ramp } from './ramps';
  import PersonaAvatar from '../../../../../inspect/src/webview/PersonaAvatar.svelte';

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
  const STUCK_NOW = ramp(0.38, 14);

  let mounted = $state(false);

  onMount(() => (mounted = true));
</script>

<Scene id="ux" label="ux" height={340}>
  <div class="canvas" style="--track: {TRACK_W}px; --stuck: {STUCK_NOW}; --stop: {STUCK_SHARE}">
    <p class="legend">two simulated users try your app.</p>

    <div class="frame">
      <div class="track">
        <svg class="lines" viewBox="0 0 {TRACK_W} 560" width={TRACK_W} height="560" aria-hidden="true">
          <path d={PATH} fill="none" stroke="#2f6bff" stroke-width="2" stroke-dasharray="6 8" />
        </svg>

        {#each SCREENS as screen, i (screen.name)}
          <figure
            class="screen"
            class:stuck={i === STUCK_INDEX}
            style="left: {FIRST_X + i * STEP_X}px; top: {centre(i).y - CARD_H / 2}px; background-image: url({FLOW_MAP}); background-size: {screen.size}%; background-position: {screen.x}% {screen.y}%"
            role="img"
            aria-label="the {screen.name} screen"
          >
            <figcaption>{screen.name}</figcaption>
            {#if i === STUCK_INDEX}
              <span class="note">stuck. can't find the download button.</span>
            {/if}
          </figure>
        {/each}

        {#if mounted}
          <span class="walker lost" style="--path: path('{PATH}')">
            <PersonaAvatar seed="lost" face="curious" color="#ff4000" size={44} label="simulated user" />
          </span>
          <span class="walker found" style="--path: path('{PATH}')">
            <PersonaAvatar seed="found" face="happy" color="#2f6bff" size={44} label="simulated user" />
          </span>
        {/if}
      </div>
    </div>
  </div>
</Scene>

<style>
  .canvas {
    --s: 0.55;
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background-color: #090909;
    background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1.5px, transparent 1.5px);
    background-size: 28px 28px;
  }

  .legend {
    position: absolute;
    top: 96px;
    left: 20px;
    margin: 0;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.04em;
    font-size: 22px;
    color: #fff;
  }

  .frame {
    width: 100%;
    height: calc(560px * var(--s));
    overflow: visible;
  }

  .track {
    position: relative;
    width: var(--track);
    height: 560px;
    transform-origin: 0 0;
    transform: translateX(calc(var(--p) * (100vw - var(--track) * var(--s)))) scale(var(--s));
  }

  .lines {
    position: absolute;
    inset: 0;
  }

  .screen {
    position: absolute;
    width: 320px;
    height: 200px;
    margin: 0;
    border-radius: 10px;
    border: 2px solid rgba(255, 255, 255, 0.14);
    background-repeat: no-repeat;
    background-color: #1a1a1a;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }

  figcaption {
    position: absolute;
    left: 0;
    top: -30px;
    font-family: 'Fragment Mono', monospace;
    font-size: 15px;
    color: rgba(255, 255, 255, 0.7);
  }

  .stuck {
    border-color: color-mix(in srgb, #ff4000 calc(var(--stuck) * 100%), rgba(255, 255, 255, 0.14));
    box-shadow: 0 0 calc(var(--stuck) * 60px) rgba(255, 64, 0, 0.55);
  }

  .stuck figcaption {
    color: color-mix(in srgb, #ff4000 calc(var(--stuck) * 100%), rgba(255, 255, 255, 0.7));
  }

  .note {
    position: absolute;
    left: 0;
    top: calc(100% + 16px);
    padding: 8px 14px;
    border-radius: 999px;
    background: #ff4000;
    color: #fff;
    font-family: var(--sx-font);
    font-size: 16px;
    white-space: nowrap;
    opacity: var(--stuck);
    transform: translateY(calc((1 - var(--stuck)) * 10px));
  }

  .walker {
    position: absolute;
    left: 0;
    top: 0;
    width: 44px;
    height: 44px;
    offset-path: var(--path);
    offset-rotate: 0deg;
    offset-anchor: 50% 100%;
  }

  .found {
    offset-distance: clamp(0%, calc(var(--p) * 125% - 5%), 100%);
  }

  .lost {
    offset-distance: clamp(0%, calc(var(--p) * 125% - 9%), var(--stop));
  }

  @media (min-width: 900px) {
    .canvas {
      --s: 1;
    }

    .legend {
      left: 6vw;
      font-size: 32px;
    }
  }
</style>
