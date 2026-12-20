<script lang="ts">
  import { GITHUB_URL } from '../links';
  import { starCta } from '../install';
  import { eventAttrs } from '../analytics/attrs';
</script>

<section class="open site-wide" aria-labelledby="open-title">
  <h2 id="open-title">open source. your code stays yours.</h2>
  <p>no lock-in. read it, run it, leave any time.</p>
  <a class="star" href={GITHUB_URL} {...eventAttrs('github_click', { place: 'open_source' })}>{starCta.label}</a>
</section>

<style>
  .open {
    display: grid;
    justify-items: center;
    gap: 20px;
    padding: var(--site-section) 20px 0;
    text-align: center;
    color: var(--site-ink);
  }

  h2 {
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    margin: 0;
    max-width: 900px;
    font-size: 44px;
    text-wrap: balance;
  }

  p {
    margin: 0;
    font-size: 18px;
    color: rgba(255, 255, 255, 0.8);
  }

  .star {
    padding: 14px 24px;
    border: 1px solid rgba(255, 255, 255, 0.4);
    border-radius: 999px;
    color: #fff;
    font-size: 16px;
  }

  .star:hover {
    border-color: #2f6bff;
  }

  @media (min-width: 900px) {
    h2 {
      font-size: 64px;
    }
  }
</style>
