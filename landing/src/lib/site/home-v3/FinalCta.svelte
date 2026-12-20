<script lang="ts">
  import InstallCta from '../InstallCta.svelte';
</script>

<section class="closing" aria-labelledby="closing-title">
  <div class="box">
    <div class="inner">
      <h2 id="closing-title">your app, getting better every day.</h2>
      <InstallCta id="closing-install" place="closing" />
    </div>
  </div>
</section>

<style>
  .box {
    padding: 24px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    background: radial-gradient(60% 120% at 50% 120%, rgba(255, 64, 0, 0.28), transparent 70%), #101010;
  }

  .inner {
    display: grid;
    justify-items: center;
    gap: 32px;
    padding: 48px 0;
    text-align: center;
  }

  h2 {
    margin: 0;
    max-width: 800px;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    font-size: 44px;
    text-wrap: balance;
  }

  @media (min-width: 900px) {
    h2 {
      font-size: 72px;
    }

    .inner {
      padding: 80px 0;
    }
  }
</style>
