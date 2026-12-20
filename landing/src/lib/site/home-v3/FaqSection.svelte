<script lang="ts">
  import Panel from './Panel.svelte';
  import Head from './Head.svelte';
  import { FAQ } from './faq';
</script>

<Panel id="faq">
  <div class="split">
    <Head id="faq" title="questions." lead="short answers." />
    <div>
      {#each FAQ as item (item.q)}
        <details>
          <summary>{item.q}</summary>
          <p>{item.a}</p>
        </details>
      {/each}
    </div>
  </div>
</Panel>

<style>
  details {
    padding: 16px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }

  summary {
    cursor: pointer;
    font-size: 18px;
    letter-spacing: -0.03em;
    list-style: none;
    color: #fff;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  p {
    margin: 12px 0 0;
    font-size: 16px;
    line-height: 1.4;
    color: rgba(255, 255, 255, 0.55);
  }

  @media (min-width: 900px) {
    .split {
      display: grid;
      align-items: start;
      grid-template-columns: 1fr 1.2fr;
      gap: 64px;
    }
  }
</style>
