<script lang="ts">
  import type { Snippet } from 'svelte';

  export type Span = 'two' | 'three' | 'four' | 'full';

  let { title, copy, span = 'three', children }: { title: string; copy: string; span?: Span; children: Snippet } = $props();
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
    gap: 18px;
    padding: 22px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 22px;
    background: var(--surface, #0e0e10);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    overflow: hidden;
    transition: border-color 0.2s ease;
  }

  .cell:hover {
    border-color: rgba(255, 255, 255, 0.15);
  }

  header {
    display: grid;
    gap: 6px;
  }

  h3 {
    margin: 0;
    font-family: var(--sx-font);
    font-weight: 600;
    font-size: 20px;
    letter-spacing: -0.035em;
    line-height: 1.1;
    color: #fff;
  }

  p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.45;
    letter-spacing: -0.01em;
    color: rgba(255, 255, 255, 0.56);
  }

  .visual {
    display: grid;
    align-items: stretch;
    align-content: stretch;
    min-height: 0;
  }

  @media (min-width: 900px) {
    .cell {
      gap: 20px;
      padding: 26px;
    }

    h3 {
      font-size: 21px;
    }

    .two {
      grid-column: span 2;
    }

    .three {
      grid-column: span 3;
    }

    .four {
      grid-column: span 4;
    }

    .full {
      grid-column: 1 / -1;
    }
  }
</style>
