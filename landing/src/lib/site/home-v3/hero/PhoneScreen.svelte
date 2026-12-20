<script lang="ts">
  import DeviceChrome from '../../../../../../inspect/src/webview/DeviceChrome.svelte';
  import { SIZES, Size } from '../../../../../../inspect/src/webview/sizes';
  import ChatPane from './ChatPane.svelte';
  import { EDITOR_CLASS, EDITOR_CSS } from './editor-theme';
  import { SITE_BEFORE } from './demo';
  import { Channel, type Frame } from './timeline';

  let { frame }: { frame: Frame } = $props();

  const SPEC = SIZES[Size.Iphone15];
  const DEVICE = SPEC.frame!;
  const WIDTH = SPEC.width!;
  const HEIGHT = SPEC.height!;
  const FIXED_AT = 0.5;

  let page = $state<HTMLIFrameElement>();

  const fixed = $derived(frame[Channel.Fix] >= FIXED_AT);

  const paint = (): void => page?.contentDocument?.documentElement?.toggleAttribute('data-fixed', fixed);

  $effect(() => {
    fixed;
    paint();
  });
</script>

<svelte:head>{@html `<style>${EDITOR_CSS}</style>`}</svelte:head>

<div class="{EDITOR_CLASS} phone" style="--bezel: {DEVICE.bezel}px; --radius: {DEVICE.radius}px; width: {WIDTH + DEVICE.bezel * 2}px; height: {HEIGHT + DEVICE.bezel * 2}px">
  <div class="screen" style="width: {WIDTH}px; height: {HEIGHT}px">
    <iframe bind:this={page} title="Phone preview" src="{SITE_BEFORE}/index.html" onload={paint} tabindex="-1" scrolling="no"></iframe>
    <DeviceChrome frame={DEVICE} scale={1} landscape={false} />
    <div class="sheet"><ChatPane {frame} /></div>
  </div>
</div>

<style>
  .phone {
    box-sizing: border-box;
    padding: var(--bezel);
    border-radius: calc(var(--radius) + var(--bezel) * 0.4);
    background: #0d0d0d;
    box-shadow: 0 0 0 2px #3a3a3c, 0 40px 90px rgba(0, 0, 0, 0.55);
  }

  .screen {
    position: relative;
    overflow: hidden;
    border-radius: var(--radius);
    background: #fff;
  }

  iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
    pointer-events: none;
  }

  .sheet {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    height: 46%;
    border-radius: 24px 24px 0 0;
    overflow: hidden;
    background: var(--ui-panel);
    box-shadow: 0 -1px 0 var(--ui-divider), 0 -20px 40px rgba(0, 0, 0, 0.35);
    color: var(--ui-text);
    font-family: var(--vscode-font-family);
    font-size: var(--ui-text-md);
  }
</style>
