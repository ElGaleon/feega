<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import HeroTitle from '../../home/HeroTitle.svelte';
  import InstallCta from '../../InstallCta.svelte';
  import { EDITOR_ICONS } from '../../editor-icons';
  import PixelCover from './PixelCover.svelte';
  import Scaled from './Scaled.svelte';
  import { Fit } from './fit';
  import PlatformIcons from './PlatformIcons.svelte';
  import { LOOP_MS, STILL_FRAME, frameAt, type Frame } from './timeline';

  const LEAD = 'change any screen in a click, see where users get stuck, and let your agent handle the rest.';
  const EDITOR = { width: 1100, height: 688 };

  let frame = $state<Frame>(frameAt(0));
  let Editor = $state<Component<{ frame: Frame }>>();
  let band: HTMLElement;

  onMount(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    let raf = 0;
    let origin = performance.now();
    let pausedAt = 0;

    void import('./Editor.svelte').then((m) => (Editor = m.default));

    if (reduced) {
      frame = STILL_FRAME;
      return;
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      frame = frameAt(((now - origin) % LOOP_MS) / LOOP_MS);
    };

    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) {
        return;
      }

      visible = entry.isIntersecting;

      if (!visible) {
        cancelAnimationFrame(raf);
        pausedAt = performance.now();
        return;
      }

      origin += performance.now() - pausedAt;
      raf = requestAnimationFrame(tick);
    });

    watch.observe(band);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  });
</script>

<section class="hero-band" id="hero" bind:this={band} aria-label="feega">
  <div class="panel left">
    <img class="icon" src="/site/apple-touch-icon.png" alt="Feega" width="56" height="56" />

    <h1 data-agent-id="hero-title"><HeroTitle /></h1>

    <p class="lead" data-agent-id="hero-lead">{LEAD}</p>

    <InstallCta id="hero-install" place="hero" />

    <div class="platforms"><PlatformIcons vscode={EDITOR_ICONS['VS Code']} /></div>
  </div>

  <div class="panel art" data-hides-ask-ai>
    <PixelCover />
    <div class="window">
      <div class="titlebar" aria-hidden="true"><i class="r"></i><i class="y"></i><i class="g"></i></div>
      <div class="content">
        {#if Editor}
          <Scaled width={EDITOR.width} height={EDITOR.height} fit={Fit.Width}><Editor {frame} /></Scaled>
        {/if}
      </div>
    </div>
  </div>
</section>

<style>
  .hero-band {
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
    width: 100%;
    padding: 68px 10px 12px;
    box-sizing: border-box;
    background: #000;
    font-family: var(--sx-font);
  }

  .panel {
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 22px;
    background: #0b0b0d;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  }

  .left {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 24px;
    padding: 40px 26px;
    background: radial-gradient(circle at 12% 10%, rgba(255, 81, 0, 0.07), transparent 46%), #0b0b0d;
    color: #fff;
    text-align: left;
  }

  .icon {
    border-radius: 14px;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 10px 28px rgba(0, 0, 0, 0.45);
  }

  h1 {
    margin: 0;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1.05;
  }

  .hero-band h1 :global(.line) {
    font-family: var(--sx-font);
    font-size: clamp(34px, 10vw, 46px);
    white-space: normal;
  }

  .hero-band h1 :global(.quiet) {
    color: rgba(255, 255, 255, 0.52);
  }

  .lead {
    margin: 0;
    max-width: 36ch;
    font-size: 16px;
    line-height: 1.5;
    letter-spacing: -0.015em;
    color: rgba(255, 255, 255, 0.68);
  }

  .left :global(.install) {
    align-items: flex-start;
    margin-top: 2px;
  }

  .left :global(.buttons) {
    justify-content: flex-start;
  }

  .platforms {
    margin-top: 2px;
    color: rgba(255, 255, 255, 0.48);
  }

  .art {
    aspect-ratio: 4 / 3;
  }

  .window {
    position: absolute;
    top: 50%;
    left: 6%;
    width: 112%;
    overflow: hidden;
    border-radius: 12px;
    background: #181818;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 32px 84px rgba(0, 0, 0, 0.68);
    transform: translateY(-50%);
  }

  .titlebar {
    display: flex;
    flex: none;
    gap: 6px;
    align-items: center;
    height: 24px;
    padding: 0 11px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    background: #222;
  }

  .titlebar i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
  }

  .r {
    background: #ff5f57;
  }

  .y {
    background: #febc2e;
  }

  .g {
    background: #28c840;
  }

  .content {
    position: relative;
    aspect-ratio: 16 / 10;
  }

  @media (min-width: 1100px) {
    .hero-band {
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      height: clamp(600px, 78svh, 740px);
      padding: 68px 12px 12px;
    }

    .left {
      padding: 52px 64px;
    }

    .hero-band h1 :global(.line) {
      font-size: clamp(36px, 3.4vw, 52px);
    }

    .lead {
      font-size: 17.5px;
    }

    .art {
      aspect-ratio: auto;
    }

    .window {
      left: 50%;
      width: 90%;
      border-radius: 14px;
      transform: translate(-50%, -50%);
    }

    .titlebar {
      gap: 7px;
      height: 28px;
      padding: 0 12px;
    }

    .titlebar i {
      width: 10px;
      height: 10px;
    }
  }
</style>
