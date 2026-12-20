<script lang="ts">
  import type { Snippet } from 'svelte';

  let { index, count, place = 'center', children }: { index: number; count: number; place?: 'center' | 'bottom'; children: Snippet } = $props();

  const centre = $derived((index + 0.5) / count);
  const held = $derived(index === 0 ? `max(var(--p), ${centre})` : index === count - 1 ? `min(var(--p), ${centre})` : 'var(--p)');
</script>

<div class="layer" class:bottom={place === 'bottom'} style="--d: calc({held} * {count} - {index + 0.5})">
  {@render children()}
</div>

<style>
  .layer {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    opacity: clamp(0, calc((0.54 - max(var(--d), calc(var(--d) * -1))) * 10), 1);
    pointer-events: none;
  }

  .bottom {
    place-items: end center;
    padding: 0 20px 7svh;
    text-align: center;
  }
</style>
