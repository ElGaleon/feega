<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import CanvasShell from '../../../../../../inspect/src/webview/CanvasShell.svelte';
  import ModeRail from '../../../../../../inspect/src/webview/ModeRail.svelte';
  import Play from '@lucide/svelte/icons/play';
  import PeerAvatars from '../../../../../../inspect/src/webview/PeerAvatars.svelte';
  import ShareMenu from '../../../../../../inspect/src/webview/ShareMenu.svelte';
  import PublishButton from '../../../../../../inspect/src/webview/PublishButton.svelte';
  import SideToggle from '../../../../../../inspect/src/webview/SideToggle.svelte';
  import { selfAvatar } from '../../../../../../inspect/src/webview/avatars';
  import { ShareItem } from '../../../../../../inspect/src/webview/share-menu';
  import { NO_PUBLISH } from '../../../../../../inspect/src/webview/publish-button';
  import { Side } from '../../../../../../inspect/src/webview/side-toggle';
  import FlowsDeviceSwitch from '../../../../../../inspect/src/webview/FlowsDeviceSwitch.svelte';
  import { DeviceMode } from '../../../../../../inspect/src/webview/flow-devices.svelte';
  import { SwitchMode } from '../../../../../../inspect/src/webview/editor-mode';
  import { ZoomControls, fitView } from '../../../../../../inspect/src/webview/canvas-view';
  import { Freezing } from '../../../../../../inspect/src/webview/canvas-pool';
  import { SIZES } from '../../../../../../inspect/src/webview/sizes';
  import ChatPane from './ChatPane.svelte';
  import { EDITOR_CLASS, EDITOR_CSS } from './editor-theme';
  import { FRAMES_WIDE, ISSUE, SITE_BEFORE, boundsOf, type DemoFrame } from './demo';
  import { Channel, type Frame } from './timeline';

  let { frame }: { frame: Frame } = $props();

  const ZOOM_GAIN = 0.9;
  const FIXED_AT = 0.5;
  const ISSUE_AT = 0.5;

  const bounds = boundsOf(FRAMES_WIDE);

  let root: HTMLElement;
  let canvas = $state<HTMLElement>();
  let shell = $state<ReturnType<typeof CanvasShell<DemoFrame>>>();
  let cta = { x: 240, y: 560 };
  let wasZoomed = false;

  const fixed = $derived(frame[Channel.Fix] >= FIXED_AT);

  const badgeOf = (f: DemoFrame): string | null => {
    if (f.key !== 'desktop' || frame[Channel.Issue] < ISSUE_AT) {
      return null;
    }

    return frame[Channel.Fix] >= FIXED_AT ? 'fixed' : ISSUE;
  };

  const labelOf = (f: DemoFrame): string => `${SIZES[f.size].label} ${f.width}`;

  const pages = (): HTMLIFrameElement[] => [...root.querySelectorAll('iframe')];

  const paint = (): void => {
    for (const page of pages()) {
      page.contentDocument?.documentElement?.toggleAttribute('data-fixed', fixed);
    }
  };

  const measure = (): void => {
    const rect = pages()[0]?.contentDocument?.querySelector('.cta')?.getBoundingClientRect();
    if (rect) {
      cta = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  };

  $effect(() => {
    fixed;
    paint();
  });

  $effect(() => {
    const zoom = frame[Channel.Zoom];
    if (!shell || !canvas) {
      return;
    }

    if (zoom < 0.002) {
      wasZoomed && untrack(() => shell?.fitStart());
      wasZoomed = false;
      return;
    }

    wasZoomed = true;
    const viewport = { w: canvas.clientWidth, h: canvas.clientHeight };
    const fit = fitView(bounds, viewport);
    const centre = { x: bounds.width / 2, y: bounds.height / 2 };
    const aim = { x: centre.x + (cta.x - centre.x) * zoom, y: centre.y + (cta.y - centre.y) * zoom };
    untrack(() => shell?.track(aim, fit.scale * (1 + ZOOM_GAIN * zoom)));
  });

  onMount(() => {
    const loaded = () => (measure(), paint());
    root.addEventListener('load', loaded, true);

    return () => root.removeEventListener('load', loaded, true);
  });
</script>

<svelte:head>{@html `<style>${EDITOR_CSS}</style>`}</svelte:head>

<div class="{EDITOR_CLASS} editor" bind:this={root}>
  <ModeRail mode={SwitchMode.Flows} onmode={() => undefined}>
    {#snippet top()}<img src="/site/favicon.svg" alt="" width="22" height="22" />{/snippet}
  </ModeRail>

  <aside class="chat"><ChatPane {frame} /></aside>

  <section class="main">
    <header class="bar">
      <FlowsDeviceSwitch mode={DeviceMode.Desktop} onmode={() => undefined} />
      <div class="tb-right">
        <PeerAvatars peers={[]} me={selfAvatar('you@feega.app')} onjump={() => undefined} />
        <button type="button" class="tb-play" aria-label="Play"><Play size={14} /></button>
        <ShareMenu items={[ShareItem.Share]} onpick={() => undefined} />
        <PublishButton publish={NO_PUBLISH} oninfo={() => undefined} ondeploy={async () => undefined} onagent={() => undefined} oncopy={() => undefined} onopen={() => undefined} />
        <SideToggle side={Side.Right} on={true} title="Sidebar" testid="bar-toggle" onclick={() => undefined} />
      </div>
    </header>

    <div class="canvas" bind:this={canvas}>
      <CanvasShell
        bind:this={shell}
        frames={FRAMES_WIDE}
        {bounds}
        label="Design"
        testid="hero-canvas"
        zoomControls={ZoomControls.Hidden}
        freezing={Freezing.Never}
        frameLabel={labelOf}
        frameBadge={badgeOf}
        srcOf={() => `${SITE_BEFORE}/index.html`}
        hitOf={(f) => ({ label: labelOf(f), title: labelOf(f), enabled: false })}
        onopen={() => undefined}
        onclose={() => undefined}
      >
        {#snippet card(f)}<b>{labelOf(f)}</b>{/snippet}
      </CanvasShell>
    </div>
  </section>
</div>

<style>
  .editor {
    display: flex;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--vscode-editor-background);
    color: var(--ui-text);
    font-family: var(--vscode-font-family);
    font-size: var(--ui-text-md);
    --rail-top: 52px;
  }

  .editor :global(.rail) {
    background: #121212;
  }

  .chat {
    flex: none;
    width: 250px;
    border-right: 1px solid var(--ui-divider);
    background: var(--ui-panel);
  }

  .main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 52px;
    padding: 0 12px;
    background: #121212;
  }

  .tb-right {
    display: flex;
    align-items: center;
    gap: 4px;
    --topbar-control-h: 28px;
  }

  .tb-right :global(.review-trigger) {
    height: var(--topbar-control-h);
    flex: none;
    padding: 0 12px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-accent);
    color: #fff;
    font: inherit;
    font-size: 12px;
    font-weight: 500;
  }

  .tb-play {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: var(--topbar-control-h);
    height: var(--topbar-control-h);
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-input);
    color: var(--ui-text);
    font: inherit;
  }

  .canvas {
    position: relative;
    flex: 1;
    min-height: 0;
    --canvas-bg: var(--ui-canvas-bg);
    --canvas-dot: var(--ui-canvas-dot);
  }

  .canvas :global(.canvas) {
    position: absolute;
    inset: 0;
  }
</style>
