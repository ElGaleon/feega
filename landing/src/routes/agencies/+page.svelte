<script lang="ts">
  import { AGENCIES_COMPARE, AGENCIES_CTA, AGENCIES_HERO, AGENCIES_META, AGENCIES_PRICING, AGENCIES_SOON, AGENCIES_STEPS, AGENCIES_TODAY, AGENCY_SIZES, CALL_MAILTO, leadMailto } from '$lib/site/agencies/agencies';
  import { eventAttrs } from '$lib/site/analytics/attrs';
  import { trackEvent } from '$lib/site/analytics/track';

  const FORM_ID = 'early-access';

  let email = $state('');
  let size = $state<string>(AGENCY_SIZES[0]);
  let sites = $state('');

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    trackEvent('agencies_lead_submit', { size });
    window.location.href = leadMailto({ email, size, sites });
  };
</script>

<svelte:head>
  <title>{AGENCIES_META.title}</title>
  <meta name="description" content={AGENCIES_META.description} />
  <meta property="og:title" content={AGENCIES_META.title} />
  <meta property="og:description" content={AGENCIES_META.description} />
  <meta name="twitter:title" content={AGENCIES_META.title} />
  <meta name="twitter:description" content={AGENCIES_META.description} />
</svelte:head>

<main class="page site-wide">
  <section class="hero">
    <p class="eyebrow">for agencies and freelancers</p>
    <h1>{AGENCIES_HERO.title}</h1>
    <p class="lead">{AGENCIES_HERO.lead}</p>
    <p class="hosts">{AGENCIES_HERO.hosts}</p>
    <div class="actions">
      <a class="site-pill" href="#{FORM_ID}" {...eventAttrs('agencies_cta_click', { place: 'hero' })}>{AGENCIES_CTA.early}</a>
      <a class="ghost" href={CALL_MAILTO} {...eventAttrs('agencies_cta_click', { place: 'hero-call' })}>{AGENCIES_CTA.call}</a>
    </div>
  </section>

  <section aria-labelledby="how">
    <h2 id="how">how it works</h2>
    <ol class="steps">
      {#each AGENCIES_STEPS as step, index (step.title)}
        <li>
          <span class="num">0{index + 1}</span>
          <h3>{step.title}</h3>
          <p>{step.copy}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section aria-labelledby="versus">
    <h2 id="versus">instead of</h2>
    <ul class="versus">
      {#each AGENCIES_COMPARE as row (row.name)}
        <li>
          <h3>{row.name}</h3>
          <p>{row.cost}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="today">
    <h2 id="today">what works today</h2>
    <ul class="today">
      {#each AGENCIES_TODAY as item (item)}<li>{item}</li>{/each}
    </ul>
    <p class="soon">{AGENCIES_SOON}</p>
    <p class="price">{AGENCIES_PRICING}</p>
  </section>

  <section id={FORM_ID} class="form-wrap" aria-labelledby="join">
    <h2 id="join">get early access</h2>
    <form onsubmit={submit}>
      <label>
        <span>Email</span>
        <input type="email" required autocomplete="email" bind:value={email} placeholder="you@agency.com" />
      </label>
      <label>
        <span>Agency size</span>
        <select bind:value={size}>
          {#each AGENCY_SIZES as option (option)}<option>{option}</option>{/each}
        </select>
      </label>
      <label>
        <span>How many client sites</span>
        <input type="number" min="1" inputmode="numeric" required bind:value={sites} placeholder="10" />
      </label>
      <button class="site-pill" type="submit">{AGENCIES_CTA.early}</button>
      <p class="note">Opens your email app with the details filled in. No account, no newsletter.</p>
    </form>
  </section>
</main>

<style>
  .page {
    display: grid;
    gap: 96px;
    padding: 140px 12px var(--site-section);
    color: var(--site-ink);
    font-size: 16px;
    line-height: 1.45;
  }

  .eyebrow {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 20px;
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

  h1 {
    max-width: 1000px;
    margin: 0;
    font-size: 52px;
    line-height: 0.95;
    letter-spacing: -0.05em;
    text-wrap: balance;
  }

  h2 {
    margin: 0 0 32px;
    font-size: 34px;
    line-height: 1;
    letter-spacing: -0.04em;
    font-weight: 400;
  }

  h3 {
    margin: 0;
    font-size: 22px;
    line-height: 1.1;
    letter-spacing: -0.03em;
    font-weight: 400;
  }

  p {
    margin: 0;
  }

  .lead {
    max-width: 720px;
    margin-top: 24px;
    font-size: 20px;
    line-height: 1.35;
    opacity: 0.8;
  }

  .hosts {
    margin-top: 16px;
    opacity: 0.6;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 24px;
    margin-top: 36px;
  }

  .ghost {
    color: var(--site-ink);
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .steps,
  .versus,
  .today {
    display: grid;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .steps li,
  .versus li {
    display: grid;
    gap: 10px;
    align-content: start;
    padding: 24px;
    border: 1px solid var(--site-line);
    border-radius: 8px;
  }

  .steps p,
  .versus p {
    opacity: 0.7;
  }

  .num {
    font-family: 'Fragment Mono', monospace;
    font-size: 13px;
    color: #ff5100;
  }

  .today li {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .today li::before {
    content: '';
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: var(--ui-radius-xs, 2px);
    background: #2f6bff;
  }

  .soon {
    max-width: 640px;
    margin-top: 24px;
    padding: 16px 20px;
    border-left: 2px solid #ff5100;
    background: var(--site-raised);
  }

  .price {
    margin-top: 16px;
    opacity: 0.7;
  }

  .form-wrap {
    padding: 32px 24px;
    border-radius: 12px;
    background: var(--site-raised);
  }

  form {
    display: grid;
    gap: 16px;
    max-width: 480px;
  }

  label {
    display: grid;
    gap: 6px;
  }

  label span {
    font-size: 14px;
    opacity: 0.7;
  }

  input,
  select {
    height: 44px;
    padding: 0 14px;
    border: 1px solid var(--site-line);
    border-radius: 8px;
    background: #161616;
    color: var(--site-ink);
    font: inherit;
  }

  input:focus-visible,
  select:focus-visible {
    outline: 2px solid #2f6bff;
    outline-offset: 2px;
  }

  button.site-pill {
    width: 100%;
    border: 0;
    cursor: pointer;
  }

  .note {
    font-size: 13px;
    opacity: 0.6;
  }

  @media (min-width: 810px) {
    .page {
      padding: 160px 0 var(--site-section);
      font-size: 18px;
    }

    h1 {
      font-size: 104px;
    }

    h2 {
      font-size: 48px;
    }

    .lead {
      font-size: 26px;
    }

    .steps,
    .versus {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .today {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .form-wrap {
      padding: 48px;
    }
  }
</style>
