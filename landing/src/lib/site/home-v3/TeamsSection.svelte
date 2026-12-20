<script lang="ts">
  import Scene from './Scene.svelte';
  import Visual from './Visual.svelte';

  const CURSORS = [
    { name: 'designer', tone: 'orange', x: 22, y: 30, delay: 0 },
    { name: 'pm', tone: 'blue', x: 62, y: 22, delay: -2.5 },
    { name: 'client', tone: 'orange', x: 48, y: 62, delay: -5 }
  ];
</script>

<Scene id="teams" word="teams" tone="blue">
  <div class="app">
    <img src="/img/editor/overview.webp" alt="The Feega editor with a team editing the same page" width="2880" height="1800" loading="lazy" decoding="async" />
    {#each CURSORS as cursor (cursor.name)}
      <span class="cursor {cursor.tone}" style="left: {cursor.x}%; top: {cursor.y}%; animation-delay: {cursor.delay}s">
        <svg viewBox="0 0 16 20" width="18" height="22" aria-hidden="true"><path d="M1 1l13 8-6 1.500L5 17z" fill="currentColor" /></svg>
        <b>{cursor.name}</b>
      </span>
    {/each}
  </div>
  <img class="presence" src="/img/features/collab-people.webp" alt="A live link showing who is here, with editors and viewers" width="730" height="630" loading="lazy" decoding="async" />
  <div class="studios"><Visual placeholder="Studios: a client editing their site" /></div>
  <p class="line">designers, pms and clients. same app.</p>
</Scene>

<style>
  .app {
    position: relative;
    width: min(94vw, 118svh);
    margin-top: -8svh;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 40px 120px rgba(47, 107, 255, 0.25);
    transform: scale(calc(0.84 + var(--p) * 0.16));
  }

  .app img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 14px;
  }

  .cursor {
    position: absolute;
    display: inline-flex;
    align-items: flex-start;
    gap: 2px;
    animation: roam 7.5s ease-in-out infinite;
  }

  .cursor b {
    margin-top: 14px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--c);
    font-size: 12px;
    font-weight: 500;
    color: #fff;
  }

  .orange {
    --c: #ff4000;
    color: var(--c);
  }

  .blue {
    --c: #2f6bff;
    color: var(--c);
  }

  @keyframes roam {
    25% {
      transform: translate(8vw, 6svh);
    }
    50% {
      transform: translate(2vw, 12svh);
    }
    75% {
      transform: translate(-6vw, 4svh);
    }
  }

  .presence {
    position: absolute;
    right: 3vw;
    bottom: 12svh;
    width: min(34vw, 300px);
    height: auto;
    border-radius: 12px;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
    transform: translateY(calc((0.5 - var(--p)) * 120px));
  }

  .studios {
    position: absolute;
    left: 3vw;
    bottom: 12svh;
    width: min(34vw, 260px);
    transform: translateY(calc((var(--p) - 0.5) * 120px));
  }

  .studios :global(.placeholder) {
    min-height: 0;
    padding: 12px;
    font-size: 12px;
  }

  .line {
    position: absolute;
    bottom: 5svh;
    margin: 0;
    padding: 10px 22px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.72);
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.04em;
    font-size: 24px;
    color: #fff;
  }

  @media (min-width: 900px) {
    .line {
      font-size: 40px;
      padding: 14px 32px;
    }
  }

  @media (max-width: 899px) {
    .app {
      width: 230vw;
      max-width: none;
      transform: translateX(calc((0.5 - var(--p)) * 110vw)) scale(calc(0.9 + var(--p) * 0.1));
    }
  }

  @media (max-width: 899px) {
    .presence {
      width: 52vw;
      bottom: 17svh;
    }

    .studios {
      width: 44vw;
      bottom: 27svh;
    }
  }
</style>
