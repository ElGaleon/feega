<script lang="ts">
  import { FAQ } from './faq';
</script>

<section class="faq site-wide" aria-labelledby="faq-title">
  <h2 id="faq-title">questions</h2>
  {#each FAQ as item (item.q)}
    <details>
      <summary>{item.q}</summary>
      <p>{item.a}</p>
    </details>
  {/each}
</section>

<style>
  .faq {
    max-width: 800px;
    margin: 0 auto;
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
  }

  details {
    padding: 18px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.15);
  }

  summary {
    cursor: pointer;
    font-size: 20px;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  p {
    margin: 12px 0 0;
    font-size: 16px;
    line-height: 1.4;
    color: rgba(255, 255, 255, 0.75);
  }
</style>
