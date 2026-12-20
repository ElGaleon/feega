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
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    background: #101010;
    color: var(--site-ink);
  }

  @media (min-width: 900px) {
    .panel {
      padding: 96px 65px;
    }
  }
</style>
