<script lang="ts">
  import InstallCta from '../InstallCta.svelte';
  import CityBackdrop from './CityBackdrop.svelte';
</script>

<section class="closing" aria-labelledby="closing-title">
  <CityBackdrop />
  <div class="inner">
    <h2 id="closing-title">your app, getting better every day.</h2>
    <InstallCta id="closing-install" place="closing" />
  </div>
</section>

<style>
  .closing {
    position: relative;
    height: 440px;
    overflow: hidden;
    background: #000;
  }

  .closing::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: 110px;
    z-index: 1;
    background: linear-gradient(to bottom, #000, transparent);
    pointer-events: none;
  }

  .inner {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 26px;
    padding: 0 20px 64px;
    text-align: center;
  }

  h2 {
    margin: 0;
    max-width: 15ch;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1.02;
    color: #fff;
    font-size: 36px;
    text-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
    text-wrap: balance;
  }

  .closing :global(.star) {
    background: rgba(0, 0, 0, 0.56);
    border-color: rgba(255, 255, 255, 0.28);
    backdrop-filter: blur(8px);
  }

  .closing :global(.star:hover) {
    background: rgba(0, 0, 0, 0.72);
    border-color: #fff;
  }

  @media (min-width: 900px) {
    .closing {
      height: 560px;
    }

    .inner {
      padding-bottom: 88px;
    }

    h2 {
      font-size: 56px;
    }
  }
</style>
