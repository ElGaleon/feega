<script lang="ts">
  import InstallCta from '../InstallCta.svelte';
</script>

<section class="closing site-wide">
  <h2>your app, getting better every day.</h2>
  <InstallCta id="closing-install" place="closing" />
</section>

<style>
  .closing {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 32px;
    padding: var(--site-section) 20px;
    text-align: center;
  }

  h2 {
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    margin: 0;
    font-size: 48px;
    text-wrap: balance;
  }

  @media (min-width: 810px) {
    h2 {
      font-size: 72px;
    }
  }
</style>
