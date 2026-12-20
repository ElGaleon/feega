<script lang="ts">
  import type { Snippet } from 'svelte';

  let { tone = 'blue', children }: { tone?: 'blue' | 'orange'; children: Snippet } = $props();
</script>

<div class="stage {tone}">
  {@render children()}
</div>

<style>
  .stage {
    position: relative;
    display: grid;
    place-items: center;
    padding: 20px;
    border-radius: 16px;
    overflow: hidden;
    background-color: #101010;
  }

  .blue {
    background-image:
      radial-gradient(70% 90% at 15% 10%, rgba(47, 107, 255, 0.45), transparent 70%),
      radial-gradient(60% 80% at 90% 100%, rgba(255, 64, 0, 0.3), transparent 70%);
  }

  .orange {
    background-image:
      radial-gradient(70% 90% at 85% 10%, rgba(255, 64, 0, 0.45), transparent 70%),
      radial-gradient(60% 80% at 10% 100%, rgba(47, 107, 255, 0.3), transparent 70%);
  }

  @media (min-width: 900px) {
    .stage {
      padding: 64px;
    }
  }
</style>
