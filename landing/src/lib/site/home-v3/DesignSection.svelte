<script lang="ts">
  import Head from './Head.svelte';
  import ManualEditBox from './ManualEditBox.svelte';
  import AgentEditBox from './AgentEditBox.svelte';
</script>

<section class="design" id="design" data-hides-ask-ai aria-labelledby="design-title">
  <div class="inner">
    <Head id="design" title="design by hand, or with your agents." lead="direct visual control when you want precision, proactive agents when you want speed — both write straight to your codebase." />

    <div class="grid">
      <ManualEditBox />
      <AgentEditBox />
    </div>
  </div>
</section>

<style>
  .design {
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    background: #000;
    padding: var(--rhythm, 80px) 0;
  }

  .inner {
    width: min(100% - 40px, var(--site-max));
    margin: 0 auto;
  }

  .grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
  }

  @media (min-width: 810px) {
    .inner {
      width: min(100% - 48px, var(--site-max));
    }
  }

  @media (min-width: 1080px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (min-width: 1200px) {
    .inner {
      width: min(100% - 64px, var(--site-max));
    }
  }
</style>
