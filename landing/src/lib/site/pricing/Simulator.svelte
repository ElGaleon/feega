<script lang="ts">
  import { lower } from '../lower';
  import { BANDS_NOTE, COMING_SOON } from './plan';
  import {
    AI_CREDIT_TIERS,
    MAX_EDITORS,
    NO_CREDITS,
    SIMULATOR_COMPUTE_TIERS,
    SIMULATOR_PRESETS,
    clampEditors,
    quoteOf
  } from '../../../../../packages/pricing/src/plans';
  import { CloudInterval, formatMoney, formatMoneyExact } from '../../../../../packages/pricing/src/prices';
  import type { Currency } from '../../../../../packages/pricing/src/currency';

  let { currency, interval }: { currency: Currency; interval: CloudInterval } = $props();

  let editors = $state(5);
  let computeTier = $state('Standard');
  let creditTier = $state(NO_CREDITS);

  const quote = $derived(quoteOf({ editors, computeTier, creditTier, interval }));
  const tier = $derived(SIMULATOR_COMPUTE_TIERS.find((item) => item.name === computeTier) ?? SIMULATOR_COMPUTE_TIERS[0]);
  const money = (amount: number) => formatMoney(amount, currency);
  const per = $derived(interval === CloudInterval.Annual ? 'a month, billed yearly' : 'a month');
  const hours = $derived(quote.machineHours === null ? 'intensive use' : `about ${quote.machineHours} h a month`);

  const choose = (next: number) => (editors = clampEditors(next));

  const pick = (preset: { editors: number; computeTier: string }) => {
    editors = preset.editors;
    computeTier = preset.computeTier;
    creditTier = NO_CREDITS;
  };

  const isPreset = (preset: { editors: number; computeTier: string }) =>
    editors === preset.editors && computeTier === preset.computeTier && creditTier === NO_CREDITS;
</script>

<section class="sim" aria-labelledby="sim-title" data-testid="simulator">
  <header>
    <h3 id="sim-title">build your price</h3>
    <ul class="presets" aria-label="presets">
      {#each SIMULATOR_PRESETS as preset (preset.name)}
        <li><button type="button" class:on={isPreset(preset)} aria-pressed={isPreset(preset)} onclick={() => pick(preset)} data-testid="preset-{preset.name.toLowerCase()}">{lower(preset.name)}</button></li>
      {/each}
    </ul>
  </header>

  <div class="grid">
    <div class="inputs">
      <div class="field">
        <p class="label" id="editors-label">editors</p>
        <div class="stepper" role="group" aria-labelledby="editors-label">
          <button type="button" class="step" aria-label="fewer editors" onclick={() => choose(editors - 1)} disabled={editors <= 1}>−</button>
          <input type="number" inputmode="numeric" min="1" max={MAX_EDITORS} value={editors} oninput={(event) => choose(event.currentTarget.valueAsNumber)} aria-label="editors" data-testid="sim-editors" />
          <button type="button" class="step" aria-label="more editors" onclick={() => choose(editors + 1)} disabled={editors >= MAX_EDITORS}>+</button>
        </div>
        <input class="range" type="range" min="1" max={MAX_EDITORS} value={editors} oninput={(event) => choose(event.currentTarget.valueAsNumber)} aria-label="editors slider" />
        <p class="hint">people who edit the code. each band is priced on its own.</p>
      </div>

      <div class="field">
        <p class="label">clients and viewers</p>
        <p class="free">free, unlimited</p>
      </div>

      <div class="field">
        <p class="label" id="compute-label">cloud compute <span class="soon">{COMING_SOON}</span></p>
        <div class="choices" role="group" aria-labelledby="compute-label">
          {#each SIMULATOR_COMPUTE_TIERS as item (item.name)}
            <button type="button" class:on={computeTier === item.name} aria-pressed={computeTier === item.name} onclick={() => (computeTier = item.name)} data-testid="compute-{item.name.toLowerCase()}">
              <span>{lower(item.name)}</span>
              <small>{item.extraPerMonth ? `+${money(item.extraPerMonth)}` : 'in pro'}</small>
            </button>
          {/each}
        </div>
      </div>

      <div class="field">
        <p class="label" id="credits-label">ai credits <span class="soon">{COMING_SOON}</span></p>
        <div class="choices" role="group" aria-labelledby="credits-label">
          <button type="button" class:on={creditTier === NO_CREDITS} aria-pressed={creditTier === NO_CREDITS} onclick={() => (creditTier = NO_CREDITS)} data-testid="credits-none">
            <span>none</span>
            <small>{money(0)}</small>
          </button>
          {#each AI_CREDIT_TIERS as item (item.name)}
            <button type="button" class:on={creditTier === item.name} aria-pressed={creditTier === item.name} onclick={() => (creditTier = item.name)} data-testid="credits-{item.name.toLowerCase()}">
              <span>{lower(item.name)}</span>
              <small>{money(item.perMonth)}</small>
            </button>
          {/each}
        </div>
        <p class="hint">or use your own Claude or ChatGPT subscription, free.</p>
      </div>
    </div>

    <div class="result">
      <p class="total" data-testid="sim-total">{money(quote.total)}<span> {per}</span></p>
      <p class="each" data-testid="sim-each">{formatMoneyExact(quote.perEditor, currency)} per editor</p>
      {#if quote.saving > 0}
        <p class="save" data-testid="sim-saving">you save {money(quote.saving)} a month vs {money(quote.fullPrice)}</p>
      {/if}

      <dl class="lines" data-testid="sim-lines">
        {#each quote.bands as band (band.firstEditor)}
          <div class="band"><dt>{band.count} × {money(band.perMonth)}</dt><dd>{money(band.subtotal)}</dd></div>
        {/each}
        <div><dt>editors{interval === CloudInterval.Annual ? ' (annual −20%)' : ''}</dt><dd>{money(quote.editors)}</dd></div>
        <div><dt>{lower(tier.name)} compute</dt><dd>{quote.compute ? money(quote.compute) : 'included'}</dd></div>
        <div><dt>ai credits</dt><dd>{quote.credits ? money(quote.credits) : money(0)}</dd></div>
      </dl>

      <h4>what you get</h4>
      <ul class="get" data-testid="sim-get">
        <li>{editors} {editors === 1 ? 'editor' : 'editors'} plus unlimited clients and viewers</li>
        <li>{lower(tier.machines)}, {lower(tier.size)}</li>
        <li>{hours}</li>
        <li>{quote.creditValue ? `about ${money(quote.creditValue)} of model usage` : 'your own Claude or ChatGPT agent'}</li>
      </ul>

      <p class="foot">{lower(BANDS_NOTE)}</p>
    </div>
  </div>

  <div class="bar" aria-hidden="true">
    <span>{editors} {editors === 1 ? 'editor' : 'editors'}</span>
    <strong>{money(quote.total)}<small> {per}</small></strong>
  </div>
</section>

<style>
  .sim {
    margin-top: 16px;
    padding: 28px 24px 0;
    border-radius: 10px;
    background: #000;
  }

  header {
    display: grid;
    gap: 16px;
    margin-bottom: 28px;
  }

  h3 {
    margin: 0;
    font-size: 34px;
    line-height: 1;
    letter-spacing: -0.04em;
    font-weight: 400;
  }

  h4 {
    margin: 24px 0 8px;
    font-size: 15px;
    font-weight: 400;
    opacity: 0.65;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  p {
    margin: 0;
  }

  .presets {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .grid {
    display: grid;
    gap: 32px;
  }

  .inputs {
    display: grid;
    gap: 28px;
    align-content: start;
  }

  .field {
    display: grid;
    gap: 10px;
  }

  .label {
    font-size: 18px;
  }

  .hint {
    font-size: 14px;
    opacity: 0.6;
  }

  .free {
    font-size: 28px;
    letter-spacing: -0.04em;
    color: #ff5100;
  }

  .soon {
    margin-left: 8px;
    padding: 2px 10px;
    border-radius: 100px;
    box-shadow: inset 0 0 0 1px #ff5100;
    color: #ff5100;
    font-size: 12px;
    letter-spacing: 0;
    vertical-align: middle;
  }

  .stepper {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .stepper input {
    width: 88px;
    min-height: 48px;
    padding: 0 12px;
    border: 0;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px rgba(240, 238, 233, 0.3);
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 28px;
    text-align: center;
  }

  .step {
    width: 48px;
    height: 48px;
    padding: 0;
    border-radius: 100px;
    font-size: 24px;
    line-height: 1;
  }

  .range {
    width: 100%;
    accent-color: #ff5100;
  }

  button {
    min-height: 40px;
    padding: 0 16px;
    border: 0;
    border-radius: 100px;
    box-shadow: inset 0 0 0 1px rgba(240, 238, 233, 0.3);
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 15px;
    opacity: 0.7;
    cursor: pointer;
  }

  button:hover:not(:disabled) {
    opacity: 1;
  }

  button:disabled {
    opacity: 0.25;
    cursor: default;
  }

  button.on {
    background: #ff5100;
    box-shadow: none;
    color: #fff;
    opacity: 1;
  }

  button:focus-visible,
  input:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .choices button {
    display: grid;
    gap: 2px;
    min-height: 56px;
    padding: 8px 18px;
    border-radius: 14px;
    text-align: left;
  }

  .choices small {
    font-size: 13px;
    opacity: 0.75;
  }

  .result {
    padding: 24px 0 28px;
    border-top: 1px solid rgba(240, 238, 233, 0.15);
  }

  .total {
    font-size: 64px;
    line-height: 1;
    letter-spacing: -0.05em;
  }

  .total span,
  .bar small {
    margin-left: 6px;
  }

  .total span {
    font-size: 18px;
    letter-spacing: 0;
    opacity: 0.65;
  }

  .each {
    margin-top: 8px;
    font-size: 18px;
    opacity: 0.8;
  }

  .save {
    display: inline-block;
    margin-top: 12px;
    padding: 4px 12px;
    border-radius: 100px;
    background: #2a52ff;
    color: #fff;
    font-size: 14px;
  }

  .lines {
    display: grid;
    gap: 0;
    margin: 20px 0 0;
  }

  .lines div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 0;
    border-top: 1px solid rgba(240, 238, 233, 0.15);
  }

  .lines .band {
    padding: 4px 0 4px 16px;
    border-top: 0;
    font-size: 14px;
    opacity: 0.6;
  }

  dt,
  dd {
    margin: 0;
  }

  .get {
    display: grid;
    gap: 8px;
  }

  .get li {
    position: relative;
    padding-left: 24px;
  }

  .get li::before {
    content: '';
    position: absolute;
    top: 0.5em;
    left: 2px;
    width: 9px;
    height: 5px;
    border-bottom: 1.5px solid #ff5100;
    border-left: 1.5px solid #ff5100;
    transform: rotate(-45deg);
  }

  .foot {
    margin-top: 20px;
    font-size: 14px;
    opacity: 0.55;
  }

  .bar {
    position: sticky;
    bottom: 0;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin: 0 -24px;
    padding: 12px 24px;
    border-radius: 0 0 10px 10px;
    border-top: 1px solid rgba(240, 238, 233, 0.2);
    background: #111;
  }

  .bar strong {
    font-size: 28px;
    font-weight: 400;
    letter-spacing: -0.04em;
  }

  .bar small {
    font-size: 14px;
    opacity: 0.65;
    letter-spacing: 0;
  }

  @media (min-width: 810px) {
    .sim {
      padding: 40px 40px 0;
    }

    header {
      grid-template-columns: 1fr auto;
      align-items: center;
    }

    .grid {
      grid-template-columns: 1.1fr 1fr;
      gap: 56px;
      padding-bottom: 40px;
    }

    .result {
      position: sticky;
      top: 16px;
      align-self: start;
      padding: 24px;
      border: 0;
      border-radius: 10px;
      background: #111;
    }

    .bar {
      display: none;
    }
  }
</style>
