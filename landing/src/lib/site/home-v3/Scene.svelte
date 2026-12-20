<script lang="ts">
  import type { Snippet } from 'svelte';
  import { trackProgress } from './scroll-progress';

  let { id, word, tone = 'blue', children }: { id: string; word: string; tone?: 'blue' | 'orange'; children: Snippet } = $props();

  let scene: HTMLElement;

  $effect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return trackProgress(scene, reduced);
  });
</script>

<section class="scene {tone}" {id} bind:this={scene} aria-label={word}>
  <div class="pin">
    <div class="word" aria-hidden="true">{word}</div>
    {@render children()}
  </div>
</section>

<style>
  .scene {
    --p: 0.5;
    position: relative;
    height: 320svh;
    background: #000;
  }

  .pin {
    position: sticky;
    top: 0;
    display: grid;
    place-items: center;
    height: 100svh;
    overflow: clip;
  }

  .word {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-family: var(--sx-font);
    font-weight: 600;
    font-size: min(30vw, 46svh);
    letter-spacing: -0.06em;
    line-height: 1;
    color: transparent;
    -webkit-text-stroke: 2px var(--stroke);
    transform: translateX(calc((0.5 - var(--p)) * 18%));
    user-select: none;
  }

  .blue {
    --stroke: rgba(47, 107, 255, 0.55);
  }

  .orange {
    --stroke: rgba(255, 64, 0, 0.6);
  }

  @media (prefers-reduced-motion: reduce) {
    .scene {
      height: 100svh;
    }

    .pin {
      position: relative;
    }
  }
</style>
