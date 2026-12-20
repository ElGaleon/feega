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
    min-height: 220px;
    padding: 20px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    background: var(--surface, #101010);
    overflow: hidden;
  }

  h3 {
    margin: 0 0 6px;
    font-family: var(--sx-font);
    font-weight: 600;
    font-size: 19px;
    letter-spacing: -0.04em;
    line-height: 1.1;
    color: #fff;
  }

  p {
    margin: 0;
    font-size: 15px;
    line-height: 1.3;
    color: rgba(255, 255, 255, 0.55);
  }

  .visual {
    display: grid;
    align-items: end;
    align-content: end;
    min-height: 0;
  }

  @media (min-width: 900px) {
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
