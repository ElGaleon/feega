<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Fit } from './fit';

  let { width, height, fit = Fit.Contain, children }: { width: number; height: number; fit?: Fit; children: Snippet } = $props();

  let box = $state({ w: 0, h: 0 });

  const scale = $derived(box.w === 0 ? 0 : fit === Fit.Width ? box.w / width : Math.min(box.w / width, box.h / height));
</script>

<div class="box" bind:clientWidth={box.w} bind:clientHeight={box.h}>
  <div class="stage" style="width: {width}px; height: {height}px; transform: translate(-50%, -50%) scale({scale}); opacity: {scale === 0 ? 0 : 1}">
    {@render children()}
  </div>
</div>

<style>
  .box {
    position: absolute;
    inset: 0;
  }

  .stage {
    position: absolute;
    top: 50%;
    left: 50%;
    transform-origin: center;
  }
</style>
