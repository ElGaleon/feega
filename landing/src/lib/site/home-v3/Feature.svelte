<script lang="ts">
  import type { Snippet } from 'svelte';

  let { id, title, points, visual, link }: { id: string; title: string; points: readonly string[]; visual: Snippet; link?: { href: string; label: string } } = $props();
</script>

<section class="feature site-wide" {id} aria-labelledby="{id}-title">
  <div class="copy">
    <h2 id="{id}-title">{title}</h2>
    <ul>
      {#each points as point (point)}<li>{point}</li>{/each}
    </ul>
    {#if link}<a href={link.href}>{link.label} →</a>{/if}
  </div>
  <div class="visual">{@render visual()}</div>
</section>

<style>
  .feature {
    display: grid;
    gap: 40px;
    align-items: center;
    padding: var(--site-section) 20px 0;
    color: var(--site-ink);
  }

  h2 {
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    margin: 0 0 24px;
    font-size: 44px;
    text-wrap: balance;
  }

  ul {
    display: grid;
    gap: 10px;
    margin: 0 0 24px;
    padding: 0;
    list-style: none;
    font-size: 18px;
    line-height: 1.3;
    color: rgba(255, 255, 255, 0.8);
  }

  li::before {
    content: '';
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 12px;
    border-radius: 50%;
    background: var(--site-accent);
  }

  a {
    color: #2f6bff;
    font-size: 16px;
  }

  .visual {
    display: grid;
    gap: 16px;
  }

  @media (min-width: 900px) {
    .feature {
      grid-template-columns: 1fr 1.4fr;
      gap: 64px;
    }

    h2 {
      font-size: 64px;
    }
  }
</style>
