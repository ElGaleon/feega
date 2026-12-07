<script lang="ts">
  import { AGENCIES_PATH, HOME_AGENCIES } from '../agencies/agencies';
  import { eventAttrs } from '../analytics/attrs';
</script>

<section class="agencies site-wide" aria-labelledby="agencies-title">
  <p class="eyebrow">{HOME_AGENCIES.eyebrow}</p>
  <h2 id="agencies-title">{HOME_AGENCIES.title}</h2>

  <ol class="steps">
    {#each HOME_AGENCIES.steps as step (step)}<li>{step}</li>{/each}
  </ol>

  <a class="more" href={AGENCIES_PATH} {...eventAttrs('agencies_cta_click', { place: 'home' })}>{HOME_AGENCIES.link} →</a>
</section>

<style>
  .agencies {
    padding: var(--site-section) 12px 0;
    color: var(--site-ink);
  }

  .eyebrow {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-family: 'Fragment Mono', monospace;
    font-size: 13px;
  }

  .eyebrow::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: var(--ui-radius-xs, 2px);
    background: #ff5100;
  }

  h2 {
    max-width: 900px;
    margin: 16px 0 0;
    text-wrap: balance;
    font-size: 34px;
    line-height: 36px;
    letter-spacing: -0.04em;
    font-weight: 400;
  }

  .steps {
    display: grid;
    gap: 8px;
    margin: 24px 0 0;
    padding: 0;
    list-style: none;
    counter-reset: step;
    opacity: 0.8;
  }

  .steps li {
    display: flex;
    gap: 12px;
    counter-increment: step;
  }

  .steps li::before {
    content: '0' counter(step);
    font-family: 'Fragment Mono', monospace;
    color: #ff5100;
  }

  .more {
    display: inline-block;
    margin-top: 24px;
    color: var(--site-ink);
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  @media (min-width: 810px) {
    .agencies {
      padding: var(--site-section) 0 0;
    }

    h2 {
      font-size: 40px;
      line-height: 42px;
    }

    .steps {
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      gap: 24px;
      max-width: 900px;
    }
  }
</style>
