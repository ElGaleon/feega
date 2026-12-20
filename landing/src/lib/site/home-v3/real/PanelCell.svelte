<script lang="ts">
  import { onMount, tick, type Component } from 'svelte';
  import Ui from './Ui.svelte';
  import { Scene } from './chat-demo.svelte';

  let { scene, height }: { scene: Scene; height: number } = $props();

  const OPEN_TOOL = 'details[data-testid="ai-tool"]:has(.tool-title)';

  let Panel = $state.raw<Component<any> | null>(null);
  let props = $state.raw<Record<string, unknown>>({});
  let root: HTMLElement | undefined = $state();

  async function settle() {
    await tick();
    const { attachDemoFiles } = await import('./attach-demo');

    if (scene === Scene.Attach) {
      await attachDemoFiles(root!);
    }

    if (scene === Scene.Edit) {
      root!.querySelectorAll<HTMLDetailsElement>(OPEN_TOOL).forEach((tool) => {
        tool.open = tool.querySelector('.diff') !== null || tool.textContent?.includes('Edit') === true;
      });
    }
  }

  onMount(async () => {
    const [{ demoChat }, panel] = await Promise.all([import('./chat-demo.svelte'), import('../../../../../../inspect/src/webview/AiPanel.svelte')]);
    props = { store: demoChat(scene), context: null, tohost: () => undefined, capture: async () => null };
    Panel = panel.default;
    await settle();
  });
</script>

<div class="slot" style:height="{height}px" bind:this={root}>
  <Ui>
    {#if Panel}
      <Panel {...props} />
    {/if}
  </Ui>
</div>

<style>
  .slot {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
  }
</style>
