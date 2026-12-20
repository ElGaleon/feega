<script lang="ts">
  import type { Snippet } from 'svelte';

  let { id, children }: { id: string; children: Snippet } = $props();
</script>

<section class="panel" {id} aria-labelledby="{id}-title">
  {@render children()}
</section>

<style>
  .panel {
    padding: 40px 20px;
    border-radius: 14px;
    background: #0e0e0e;
    color: var(--site-ink);
  }

  @media (min-width: 900px) {
    .panel {
      padding: 96px 65px;
    }
  }
</style>
