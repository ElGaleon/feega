<script lang="ts">
  import { CloudInterval, ANNUAL_SAVING_PERCENT } from '../../../../../packages/pricing/src/prices';

  let { interval, onchoose }: { interval: CloudInterval; onchoose: (interval: CloudInterval) => void } = $props();

  const OPTIONS = [
    { value: CloudInterval.Monthly, label: 'monthly' },
    { value: CloudInterval.Annual, label: `annual −${ANNUAL_SAVING_PERCENT}%` }
  ];
</script>

<div class="switch" role="group" aria-label="billing interval">
  {#each OPTIONS as option (option.value)}
    <button type="button" class:on={interval === option.value} aria-pressed={interval === option.value} onclick={() => onchoose(option.value)} data-testid="interval-{option.value}">{option.label}</button>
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
    min-height: 32px;
    padding: 0 14px;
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
