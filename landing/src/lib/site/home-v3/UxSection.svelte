<script lang="ts">
  import Scene from './Scene.svelte';
  import Layer from './Layer.svelte';
  import Caption from './Caption.svelte';
  import Visual from './Visual.svelte';

  const LINES = ['every flow, on one canvas.', 'simulated users try your app.', 'the problems light up.'];
</script>

<Scene id="ux" word="ux" tone="orange">
  <Layer index={0} count={3}>
    <div class="canvas">
      <img class="map" src="/site/hero/flows.webp" alt="The Feega flow map with every page of a site and the paths between them" width="2560" height="1680" loading="lazy" decoding="async" />
    </div>
  </Layer>
  <Layer index={1} count={3}>
    <img class="card" src="/site/hero/personas.webp" alt="Simulated users with their goals, patience and device" width="2560" height="1680" loading="lazy" decoding="async" />
  </Layer>
  <Layer index={2} count={3}>
    <div class="card overview"><Visual placeholder="overview with the problems found" /></div>
  </Layer>
  <Caption lines={LINES} />
</Scene>

<style>
  .canvas {
    width: 100%;
    height: 100%;
    overflow: clip;
  }

  .map {
    width: max(210vw, 240svh);
    max-width: none;
    height: auto;
    transform: translate(calc(var(--p) * -42%), calc(var(--p) * -14% - 4%)) scale(1.05);
    transform-origin: 0 0;
  }

  .card {
    width: min(92vw, 118svh);
    height: auto;
    margin-top: -8svh;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 40px 120px rgba(255, 64, 0, 0.25);
    transform: scale(calc(0.9 + var(--p) * 0.1));
  }

  .overview {
    box-shadow: none;
    border: 0;
  }

  .overview :global(.placeholder) {
    min-height: 50svh;
  }

  @media (max-width: 899px) {
    .card.overview {
      width: 92vw;
      transform: none;
    }

    .card {
      width: 230vw;
      max-width: none;
      transform: translateX(calc((0.5 - var(--p)) * 110vw)) scale(calc(0.92 + var(--p) * 0.08));
    }
  }
</style>
