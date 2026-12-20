<script lang="ts">
  import Scene from './Scene.svelte';
  import DesignChat from './DesignChat.svelte';
  import { ramp, window_ } from './ramps';
  import { VISUAL_EDITOR_PATH } from '../visual-editor';

  const TEXT_WINDOW = window_(0.04, 0.32);
  const BUTTON_WINDOW = window_(0.36, 0.64);
  const CARD_WINDOW = window_(0.68, 0.98);

  const TEXT_K = ramp(0.12);
  const BUTTON_K = ramp(0.44);
  const CARD_K = ramp(0.76);
</script>

<Scene id="design" label="design" height={340}>
  <div class="site" style="--k1: {TEXT_K}; --k2: {BUTTON_K}; --k3: {CARD_K}">
    <header>
      <b>aurel</b>
      <nav><span>collection</span><span>refills</span><span>journal</span></nav>
      <span class="bag">bag (0)</span>
    </header>

    <div class="hero">
      <p class="tag">new. ambre noir, eau de parfum</p>

      <h1 class="sel" data-label="heading" style="--o: {TEXT_WINDOW}">
        <span class="was">Scent, slowly made.</span>
        <span class="now" aria-hidden="true">Scent, made for you.</span>
        <i class="chip">text. scent, made for you.</i>
      </h1>

      <p class="lead">small batch perfume, blended by hand and refilled for life.</p>

      <a class="btn sel" data-label="button" href={VISUAL_EDITOR_PATH} style="--o: {BUTTON_WINDOW}">
        shop the collection
        <i class="chip">fill. #ff4000. radius. 999</i>
      </a>
    </div>

    <div class="cards">
      <div class="card"><span class="swatch a"></span><b>ambre noir</b></div>
      <div class="card sel" data-label="card" style="--o: {CARD_WINDOW}">
        <span class="swatch b"></span><b>vétiver vert</b>
        <i class="chip">size. 1.12x</i>
      </div>
      <div class="card"><span class="swatch c"></span><b>iris poudré</b></div>
    </div>

    <DesignChat />
  </div>
</Scene>

<style>
  .site {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: 3svh;
    padding: 0 var(--gutter) 232px;
    background: #f4efe7;
    color: #1d1a16;
    font-family: var(--sx-font);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 80px 0 0;
    font-size: 15px;
  }

  header b {
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.04em;
  }

  nav {
    display: none;
    gap: 28px;
  }

  .bag {
    padding: 8px 16px;
    border-radius: 999px;
    background: #1d1a16;
    color: #f4efe7;
  }

  .hero {
    display: grid;
    align-content: center;
    justify-items: start;
    gap: 2.4svh;
  }

  .hero :global(.sel) {
    margin-top: 34px;
  }

  .tag {
    margin: 0;
    padding: 6px 12px;
    border-radius: 999px;
    background: rgba(29, 26, 22, 0.08);
    font-size: 13px;
  }

  h1 {
    position: relative;
    display: grid;
    margin: 0;
    font-size: calc(clamp(34px, 5.2vw, 76px) * (1 + var(--k1) * 0.08));
    font-weight: 500;
    letter-spacing: -0.05em;
    line-height: 0.95;
  }

  h1 span {
    grid-area: 1 / 1;
  }

  .was {
    opacity: calc(1 - var(--k1));
  }

  .now {
    opacity: var(--k1);
  }

  .lead {
    margin: 0;
    max-width: 30ch;
    font-size: clamp(15px, 1.35vw, 20px);
    line-height: 1.25;
    color: rgba(29, 26, 22, 0.7);
  }

  .btn {
    position: relative;
    padding: 13px 24px;
    border-radius: calc(6px + var(--k2) * 993px);
    background: color-mix(in srgb, #ff4000 calc(var(--k2) * 100%), #1d1a16);
    color: #fff;
    font-size: 15px;
    text-decoration: none;
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3vw;
  }

  .card {
    position: relative;
    display: grid;
    gap: 8px;
    font-size: 15px;
  }

  .card:nth-child(2) {
    transform: scale(calc(1 + var(--k3) * 0.12));
    transform-origin: bottom center;
  }

  .swatch {
    display: block;
    height: clamp(60px, 14svh, 160px);
    border-radius: 10px;
  }

  .a {
    background: #e7a57a;
  }

  .b {
    background: color-mix(in srgb, #b9c4a7 calc((1 - var(--k3)) * 100%), #2f6bff);
  }

  .c {
    background: #b8a6d1;
  }

  .sel::after {
    content: '';
    position: absolute;
    inset: -8px;
    border: 2px solid #2f6bff;
    border-radius: 4px;
    opacity: var(--o);
    pointer-events: none;
  }

  .sel::before {
    content: attr(data-label);
    position: absolute;
    left: -8px;
    top: -34px;
    padding: 3px 8px;
    border-radius: 4px 4px 4px 0;
    background: #2f6bff;
    color: #fff;
    font-size: 12px;
    letter-spacing: 0;
    line-height: 1.4;
    font-weight: 500;
    opacity: var(--o);
    z-index: 1;
    pointer-events: none;
  }

  .chip {
    position: absolute;
    left: 84px;
    top: -34px;
    padding: 6px 12px;
    border-radius: 999px;
    background: #101010;
    color: #fff;
    font-family: 'Fragment Mono', monospace;
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    letter-spacing: 0;
    line-height: 1.2;
    white-space: nowrap;
    opacity: var(--o);
    transform: none;
    z-index: 2;
  }

  @media (prefers-reduced-motion: reduce) {
    .site {
      --p: 1;
    }
  }

  @media (min-width: 900px) {
    .site {
      padding-bottom: 6svh;
    }

    nav {
      display: flex;
    }
  }
</style>
