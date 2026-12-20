<script lang="ts">
  import { onMount } from 'svelte';
  import { CITY_COLS, CITY_ROWS, cityCell } from '../home/dither';

  let canvas: HTMLCanvasElement;

  onMount(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    for (let y = 0; y < CITY_ROWS; y++) {
      for (let x = 0; x < CITY_COLS; x++) {
        ctx.fillStyle = cityCell(x, y);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
</script>

<canvas bind:this={canvas} width={CITY_COLS} height={CITY_ROWS} aria-hidden="true"></canvas>

<style>
  canvas {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 52%;
    object-fit: fill;
    image-rendering: pixelated;
  }

  @media (min-width: 900px) {
    canvas {
      height: 70%;
    }
  }
</style>
