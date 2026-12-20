<script lang="ts">
  import { onMount } from 'svelte';
  import { COLS, ROWS, sceneCell, type Scene } from '../../home/dither';

  let { scene }: { scene: Scene } = $props();

  let canvas: HTMLCanvasElement;

  const floor = sceneCell(scene, Math.floor(COLS / 2), ROWS - 1);

  onMount(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        ctx.fillStyle = sceneCell(scene, x, y);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
</script>

<div class="cover" style="background: {floor}" aria-hidden="true">
  <canvas bind:this={canvas} width={COLS} height={ROWS}></canvas>
</div>

<style>
  .cover {
    position: absolute;
    inset: 0;
  }

  canvas {
    display: block;
    width: 100%;
    aspect-ratio: 150 / 71;
    image-rendering: pixelated;
  }
</style>
