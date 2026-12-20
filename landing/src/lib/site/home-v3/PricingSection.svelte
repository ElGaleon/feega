<script lang="ts">
  import Panel from './Panel.svelte';
  import Head from './Head.svelte';
  import PriceGrid from '../pricing/PriceGrid.svelte';
  import { PLAN } from '../pricing/plan';
  import { PRICING_PATH } from '../paths';
  import type { Currency } from '../../../../../packages/pricing/src/currency';

  let { currency }: { currency: Currency } = $props();
</script>

<Panel id="pricing">
  <Head id="pricing" title="free to start. pro for teams." lead="a 7 day trial on pro." />
  <PriceGrid plan={PLAN} {currency} />
  <a href={PRICING_PATH}>see full pricing →</a>
</Panel>

<style>
  a {
    display: inline-block;
    margin-top: 32px;
    color: #2f6bff;
  }
</style>
