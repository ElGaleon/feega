<script lang="ts">
  import { Currency } from '../../../../../packages/pricing/src/currency';
  import { currencyCookie } from '../../../../../packages/pricing/src/cookie';

  let { currency, onchoose }: { currency: Currency; onchoose: (currency: Currency) => void } = $props();

  const OPTIONS = Object.values(Currency);

  function choose(option: Currency) {
    onchoose(option);
    document.cookie = currencyCookie(option, location.hostname);
  }
</script>

<div class="switch" role="group" aria-label="currency">
  {#each OPTIONS as option (option)}
    <button type="button" class:on={currency === option} aria-pressed={currency === option} onclick={() => choose(option)} data-testid="currency-{option}">{option}</button>
  {/each}
</div>

<style>
  .switch {
    display: inline-flex;
    gap: 4px;
    padding: 3px;
    border-radius: 100px;
    box-shadow: inset 0 0 0 1px rgba(240, 238, 233, 0.3);
  }

  button {
    min-width: 52px;
    min-height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 100px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 14px;
    letter-spacing: 0.02em;
    opacity: 0.65;
    cursor: pointer;
  }

  button:hover {
    opacity: 1;
  }

  button.on {
    background: rgba(240, 238, 233, 0.14);
    opacity: 1;
  }

  button:focus-visible {
    outline: 2px solid #ff5100;
    outline-offset: 2px;
  }
</style>
