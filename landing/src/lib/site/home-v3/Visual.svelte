<script lang="ts">
  let { src, alt, width, height, placeholder }: { src?: string; alt?: string; width?: number; height?: number; placeholder?: string } = $props();
</script>

{#if src}
  <img {src} {alt} {width} {height} loading="lazy" decoding="async" />
{:else}
  <div class="placeholder" role="img" aria-label="placeholder: {placeholder}">
    <span>placeholder</span>
    <b>{placeholder}</b>
  </div>
{/if}

<style>
  img {
    width: 100%;
    border-radius: var(--ui-radius-lg, 10px);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .placeholder {
    display: grid;
    place-content: center;
    gap: 6px;
    min-height: 260px;
    padding: 24px;
    border-radius: var(--ui-radius-lg, 10px);
    border: 1px dashed rgba(255, 255, 255, 0.25);
    background: #141414;
    color: rgba(255, 255, 255, 0.6);
    text-align: center;
  }

  span {
    font-family: 'Fragment Mono', monospace;
    font-size: 12px;
  }

  b {
    font-weight: 500;
    color: #fff;
  }
</style>
