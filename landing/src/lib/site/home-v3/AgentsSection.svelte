<script lang="ts">
  import Scene from './Scene.svelte';
  import Layer from './Layer.svelte';
  import Caption from './Caption.svelte';
  import Visual from './Visual.svelte';
  import { LOGOS } from '../surface/logos';
  import { LEAD_AGENTS } from '../home/works-with';

  const GEMINI = LEAD_AGENTS.find((agent) => agent.name === 'Gemini')!.icon;

  const AGENTS = [
    { name: 'claude', icon: LOGOS.Claude },
    { name: 'codex', icon: LOGOS.Codex },
    { name: 'gemini', icon: GEMINI },
    { name: 'opencode', icon: LOGOS.OpenCode },
    { name: 'antigravity', icon: LOGOS.Antigravity }
  ];

  const FOCUS = ['86% 22%', '86% 44%', '50% 50%'];
  const ZOOM = [2.6, 2.6, 1];
  const LINES = ['ask. attach files.', 'it fixes it, even with the editor closed.', 'you approve with a swipe.'];
</script>

<Scene id="agents" word="agents" tone="orange">
  {#each FOCUS as origin, i (i)}
    <Layer index={i} count={FOCUS.length}>
      <div class="frame">
        <img
          src="/img/integrations/vscode-shot-agent.webp"
          alt="An agent changes the hero button and shows the change as a diff to approve"
          width="1600"
          height="900"
          loading="lazy"
          decoding="async"
          style="transform-origin: {origin}; --zoom: {ZOOM[i]}"
        />
        {#if i === FOCUS.length - 1}
          <div class="swipe"><Visual placeholder="swipe to approve suggestions" /></div>
        {/if}
      </div>
    </Layer>
  {/each}
  <Caption lines={LINES} />
  <ul class="logos" aria-label="works with">
    {#each AGENTS as agent (agent.name)}
      <li><span class="icon">{@html agent.icon}</span>{agent.name}</li>
    {/each}
  </ul>
</Scene>

<style>
  .frame {
    position: relative;
    width: min(94vw, 118svh);
    margin-top: -8svh;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 40px 120px rgba(255, 64, 0, 0.25);
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    transform: scale(calc(var(--zoom) + var(--p) * 0.12));
  }

  .swipe {
    position: absolute;
    right: 3%;
    bottom: 4%;
    width: 34%;
  }

  .swipe :global(.placeholder) {
    min-height: 0;
    padding: 12px;
    font-size: 12px;
  }

  .logos {
    position: absolute;
    top: 88px;
    left: 20px;
    right: 20px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .logos li {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    font-size: 14px;
  }

  .icon {
    display: inline-flex;
    width: 18px;
    height: 18px;
  }

  .icon :global(svg) {
    width: 18px;
    height: 18px;
  }

  @media (max-width: 899px) {
    .frame {
      width: 200vw;
      transform: translateX(calc((0.5 - var(--p)) * 90vw));
    }

    img {
      transform: scale(calc((var(--zoom) - 1) * 0.35 + 1 + var(--p) * 0.1));
    }
  }
</style>
