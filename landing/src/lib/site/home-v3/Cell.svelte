<script lang="ts">
  import type { Snippet } from 'svelte';

  export type Span = 'one' | 'wide' | 'big' | 'full';

  let { title, copy, span = 'one', children }: { title: string; copy: string; span?: Span; children: Snippet } = $props();
</script>

<article class="cell {span}">
  <header>
    <h3>{title}</h3>
    <p>{copy}</p>
  </header>
  <div class="visual">{@render children()}</div>
</article>

<style>
  .cell {
    display: grid;
    grid-template-rows: auto 1fr;
    gap: 16px;
    min-height: 156px;
    padding: 20px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    background: var(--surface, #0e0e10);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    overflow: hidden;
    transition: border-color 0.2s ease;
  }

  .cell:hover {
    border-color: rgba(255, 255, 255, 0.14);
  }

  header {
    display: grid;
    gap: 5px;
  }

  h3 {
    margin: 0;
    font-family: var(--sx-font);
    font-weight: 600;
    font-size: 19px;
    letter-spacing: -0.03em;
    line-height: 1.12;
    color: #fff;
  }

  p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.4;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.56);
  }

  .visual {
    display: grid;
    align-items: center;
    align-content: stretch;
    min-height: 0;
  }

  @media (min-width: 900px) {
    .cell {
      gap: 18px;
      padding: 24px;
    }

    h3 {
      font-size: 20px;
    }

    .wide {
      grid-column: span 2;
    }

    .full {
      grid-column: 1 / -1;
    }

    .big {
      grid-column: span 2;
      grid-row: span 2;
    }

    .big .visual {
      align-items: stretch;
      align-content: stretch;
    }
  }
</style>
