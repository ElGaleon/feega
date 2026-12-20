<script lang="ts">
  import Layer from './Layer.svelte';

  let { lines }: { lines: readonly string[] } = $props();
</script>

{#each lines as line, i (line)}
  <Layer index={i} count={lines.length} place="bottom">
    <p>{line}</p>
  </Layer>
{/each}

<style>
  p {
    margin: 0;
    padding: 10px 22px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(10px);
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.04em;
    font-size: 24px;
    color: #fff;
  }

  @media (min-width: 900px) {
    p {
      font-size: 40px;
      padding: 14px 32px;
    }
  }
</style>
