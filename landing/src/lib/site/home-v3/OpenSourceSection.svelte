<script lang="ts">
  import Panel from './Panel.svelte';
  import Head from './Head.svelte';
  import { GITHUB_URL } from '../links';
  import { starCta } from '../install';
  import { eventAttrs } from '../analytics/attrs';
</script>

<Panel id="open">
  <div class="center">
    <Head id="open" title="open source. your code stays yours." lead="no lock-in. read it, run it, leave any time." align="center" />
    <a class="star" href={GITHUB_URL} {...eventAttrs('github_click', { place: 'open_source' })}>{starCta.label}</a>
  </div>
</Panel>

<style>
  .center {
    display: grid;
    justify-items: center;
    padding: 24px 0;
  }

  .center :global(.head) {
    margin-bottom: 32px;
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
</style>
