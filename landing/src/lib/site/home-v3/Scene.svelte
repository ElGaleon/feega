<script lang="ts">
  import type { Snippet } from 'svelte';
  import { trackProgress } from './scroll-progress';

  let { id, label, height = 320, children }: { id: string; label: string; height?: number; children: Snippet } = $props();

  let scene: HTMLElement;

  $effect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return trackProgress(scene, reduced);
  });
</script>

<section class="scene" {id} bind:this={scene} aria-label={label} style="height: {height}svh">
  <div class="pin">
    {@render children()}
  </div>
</section>

<style>
  .scene {
    --p: 0.5;
    position: relative;
  }

  .pin {
    position: sticky;
    top: 0;
    height: 100svh;
    overflow: clip;
  }

  @media (prefers-reduced-motion: reduce) {
    .scene {
      height: 100svh !important;
    }

    .pin {
      position: relative;
    }
  }
</style>
