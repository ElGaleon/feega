<script lang="ts">
  import PriceGrid from '../pricing/PriceGrid.svelte';
  import { PLAN } from '../pricing/plan';
  import { PRICING_PATH } from '../paths';
  import type { Currency } from '../../../../../packages/pricing/src/currency';

  let { currency }: { currency: Currency } = $props();
</script>

<section class="pricing site-wide" id="pricing" aria-labelledby="pricing-title">
  <h2 id="pricing-title">free to start. pro for teams.</h2>
  <PriceGrid plan={PLAN} {currency} />
  <a href={PRICING_PATH}>see full pricing →</a>
</section>

<style>
  .pricing {
    display: grid;
    gap: 32px;
    padding: var(--site-section) 12px 0;
    color: var(--site-ink);
  }

  h2 {
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    margin: 0;
    font-size: 44px;
    text-align: center;
    text-wrap: balance;
  }

  a {
    justify-self: center;
    color: #2f6bff;
  }

  @media (min-width: 900px) {
    h2 {
      font-size: 64px;
    }
  }
</style>
