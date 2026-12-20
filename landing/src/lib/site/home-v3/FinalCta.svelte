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
    display: grid;
    place-items: center;
    min-height: 640px;
    padding: var(--rhythm, 80px) 20px 300px;
    overflow: hidden;
    background: #000;
  }

  .inner {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 24px;
    text-align: center;
  }

  h2 {
    margin: 0;
    max-width: 16ch;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    font-size: 34px;
    text-wrap: balance;
  }

  @media (min-width: 900px) {
    .closing {
      min-height: 780px;
      padding: var(--rhythm, 120px) 40px 340px;
    }

    h2 {
      font-size: 56px;
    }
  }
</style>
