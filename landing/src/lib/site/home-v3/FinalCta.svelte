<script lang="ts">
  import InstallCta from '../InstallCta.svelte';
  import Stage from './Stage.svelte';
</script>

<section class="closing" aria-labelledby="closing-title">
  <Stage tone="orange">
    <div class="inner">
      <h2 id="closing-title">your app, getting better every day.</h2>
      <InstallCta id="closing-install" place="closing" />
    </div>
  </Stage>
</section>

<style>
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
