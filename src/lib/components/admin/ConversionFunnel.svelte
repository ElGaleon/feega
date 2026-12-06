
<script lang="ts">
  import './flow.css';
  import { Basis, type ConversionStep } from '$lib/admin/conversion';

  let { steps }: { steps: ConversionStep[] } = $props();

  const NONE = '—';
  const MIN_WIDTH = 0.6;
  const SOURCE_NAMES = { [Basis.Landing]: 'Vercel Analytics', [Basis.Usage]: 'Usage events' };

  const top = $derived(Math.max(1, ...steps.map((step) => step.count)));
  const width = (count: number) => (count === 0 ? 0 : Math.max(MIN_WIDTH, (count / top) * 100));
  const share = (value: number | null) => (value === null ? NONE : `${value}%`);
  const detail = (step: ConversionStep) =>
    `${step.label}: ${step.count.toLocaleString('en')} from ${SOURCE_NAMES[step.basis]}, ${share(step.ofPrevious)} of the step before, ${share(step.ofVisitors)} of landing visitors`;
  const switched = (index: number) => index > 0 && steps[index - 1].basis !== steps[index].basis;
</script>

<div class="funnel">
  <div class="head" aria-hidden="true">
    <span>Step</span><span></span><span>Count</span><span>Of previous</span><span>Of visitors</span>
  </div>
  <ul>
    {#each steps as step, index (step.id)}
      {#if switched(index)}
        <li class="gap" aria-hidden="true"><span>Different source from here: counted over the same range, not linked to the visitors above.</span></li>
      {/if}
      <li title={detail(step)} aria-label={detail(step)}>
        <span class="name">{step.label}<small>{SOURCE_NAMES[step.basis]}</small></span>
        <span class="track"><span class="part" class:usage={step.basis === Basis.Usage} style="width: {width(step.count)}%"></span></span>
        <span class="num">{step.count.toLocaleString('en')}</span>
        <span class="num dim">{share(step.ofPrevious)}{#if step.exceedsPrevious}<sup title="More than the step before: this source also counts people who never visited the landing">*</sup>{/if}</span>
        <span class="num dim">{share(step.ofVisitors)}</span>
      </li>
    {/each}
  </ul>
  <p class="legend"><span class="key landing"></span>Landing, measured by Vercel <span class="key usage"></span>Installs and usage, measured by Feega</p>
</div>

<style>
  .funnel {
    padding: 20px 24px;
    border: 1px solid var(--sx-line);
    border-radius: var(--sx-radius-xl);
    background: var(--fd-card);
    font-variant-numeric: tabular-nums;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .head,
  li:not(.gap) {
    display: grid;
    grid-template-columns: minmax(130px, 230px) 1fr 70px 84px 84px;
    align-items: center;
    gap: 14px;
    font-size: 14px;
  }

  .head {
    margin-bottom: 14px;
    font-size: 13px;
    color: var(--sx-ink-3);
  }

  .head span:nth-child(n + 3),
  .num {
    text-align: right;
  }

  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  small {
    font-size: 12px;
    color: var(--sx-ink-3);
  }

  .dim {
    color: var(--sx-ink-3);
  }

  .gap {
    padding: 8px 0 0;
    border-top: 1px dashed var(--sx-line);
    font-size: 12px;
    color: var(--sx-ink-3);
  }

  .track {
    height: 10px;
    border-radius: var(--sx-pill);
    background: var(--sx-line);
    overflow: hidden;
  }

  .part {
    display: block;
    height: 100%;
    border-radius: var(--sx-pill);
    background: var(--fx-orange);
  }

  .part.usage,
  .key.usage {
    background: var(--fx-blue);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 16px 0 0;
    font-size: 13px;
    color: var(--sx-ink-3);
  }

  .key {
    width: 10px;
    height: 10px;
    border-radius: var(--sx-pill);
  }

  .key.landing {
    background: var(--fx-orange);
  }

  .key:not(:first-child) {
    margin-left: 12px;
  }

  @media (max-width: 767px) {
    .funnel {
      padding: 16px;
    }

    .head {
      display: none;
    }

    li:not(.gap) {
      grid-template-columns: 1fr auto auto auto;
      gap: 6px 12px;
    }

    .name {
      grid-column: 1;
      grid-row: 1;
    }

    .track {
      grid-column: 1 / -1;
      grid-row: 2;
    }

    .num {
      grid-row: 1;
    }
  }
</style>
