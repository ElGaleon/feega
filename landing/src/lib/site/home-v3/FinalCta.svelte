<script lang="ts">
  import InstallCta from '../InstallCta.svelte';
  import Stage from './Stage.svelte';
  import { Scene } from '../home/dither';
</script>

<section class="closing" aria-labelledby="closing-title">
  <Stage scene={Scene.Dusk}>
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
    gap: 24px;
    padding: 32px 24px;
    border-radius: 16px;
    background: #101010;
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
    h2 {
      font-size: 56px;
    }

    .inner {
      padding: 48px 64px;
    }
  }
</style>
