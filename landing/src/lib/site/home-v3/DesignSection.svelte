<script lang="ts">
  import Head from './Head.svelte';
  import ManualEditBox from './ManualEditBox.svelte';
  import AgentEditBox from './AgentEditBox.svelte';
</script>

<section class="design" id="design" data-hides-ask-ai aria-labelledby="design-title">
  <div class="inner">
    <Head id="design" align="center" title="design by hand, or with your agents." lead="direct visual control when you want precision, proactive agents when you want speed — both write straight to your codebase." />

    <div class="grid">
      <ManualEditBox />
      <AgentEditBox />
    </div>
  </div>
</section>

<style>
  .design {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    padding: 112px 10px 96px;
    background: #000;
  }

  .inner {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .inner :global(.head) {
    padding-inline: 12px;
    margin-bottom: 40px;
  }

  .grid {
    display: grid;
    flex: 1;
    min-height: 0;
    grid-template-columns: 1fr;
    gap: 10px;
  }

  @media (min-width: 1100px) {
    .design {
      padding: 152px 12px 136px;
    }

    .inner :global(.head) {
      padding-inline: 24px;
      margin-bottom: 52px;
    }

    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: minmax(0, 1fr);
      height: clamp(580px, 76svh, 760px);
      gap: 12px;
    }
  }
</style>
