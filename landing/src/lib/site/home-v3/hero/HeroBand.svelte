<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import HeroTitle from '../../home/HeroTitle.svelte';
  import InstallCta from '../../InstallCta.svelte';
  import { EDITOR_ICONS } from '../../editor-icons';
  import { Scene } from '../../home/dither';
  import Backdrop from '../Backdrop.svelte';
  import Scaled from './Scaled.svelte';
  import { Fit } from './fit';
  import PlatformIcons from './PlatformIcons.svelte';
  import { LOOP_MS, STILL_FRAME, frameAt, type Frame } from './timeline';

  const LEAD = 'change any screen in a click, see where users get stuck, and let your agent handle the rest.';
  const EDITOR = { width: 1120, height: 800 };
  const PHONE = { width: 417, height: 876 };

  let frame = $state<Frame>(frameAt(0));
  let Editor = $state<Component<{ frame: Frame }>>();
  let Phone = $state<Component<{ frame: Frame }>>();
  let band: HTMLElement;

  onMount(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    let raf = 0;
    let origin = performance.now();
    let pausedAt = 0;

    void import('./Editor.svelte').then((m) => (Editor = m.default));
    void import('./PhoneScreen.svelte').then((m) => (Phone = m.default));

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

  <div class="panel wide" data-hides-ask-ai>
    <Backdrop scene={Scene.Dusk} />
    <div class="window">
      <div class="titlebar" aria-hidden="true"><i class="r"></i><i class="y"></i><i class="g"></i></div>
      <div class="content">
        {#if Editor}
          <Scaled width={EDITOR.width} height={EDITOR.height} fit={Fit.Width}><Editor {frame} /></Scaled>
        {/if}
      </div>
    </div>
  </div>

  <div class="panel phone" data-hides-ask-ai>
    <Backdrop scene={Scene.Sunset} />
    <div class="device">
      {#if Phone}
        <Scaled width={PHONE.width} height={PHONE.height}><Phone {frame} /></Scaled>
      {/if}
    </div>
  </div>
</section>

<style>
  .hero-band {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    width: 100%;
    padding: 64px 8px 8px;
    box-sizing: border-box;
    background: #000;
    font-family: var(--sx-font);
  }

  .panel {
    position: relative;
    overflow: hidden;
    border-radius: 20px;
    background: #0b0b0b;
  }

  .left {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 22px;
    padding: 36px 24px;
    color: #fff;
    text-align: left;
  }

  .icon {
    border-radius: 14px;
  }

  h1 {
    margin: 0;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
  }

  .hero-band h1 :global(.line) {
    font-family: var(--sx-font);
    font-size: clamp(36px, 10.5vw, 46px);
    white-space: normal;
  }

  .hero-band h1 :global(.quiet) {
    color: rgba(255, 255, 255, 0.5);
  }

  .lead {
    margin: 0;
    max-width: 34ch;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.72);
  }

  .left :global(.install) {
    align-items: flex-start;
  }

  .left :global(.buttons) {
    justify-content: flex-start;
  }

  .platforms {
    color: rgba(255, 255, 255, 0.6);
  }

  .wide {
    aspect-ratio: 5 / 4;
  }

  .window {
    position: absolute;
    inset: 9% -22% auto 7%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 12px;
    background: #181818;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 40px 100px rgba(0, 0, 0, 0.6);
  }

  .titlebar {
    display: flex;
    gap: 7px;
    align-items: center;
    height: 28px;
    padding: 0 12px;
    flex: none;
    background: #232323;
  }

  .titlebar i {
    width: 11px;
    height: 11px;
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
    aspect-ratio: 1120 / 800;
  }

  .phone {
    aspect-ratio: 4 / 5;
  }

  .device {
    position: absolute;
    inset: 6% 8% 0;
  }

  @media (min-width: 1100px) {
    .hero-band {
      grid-template-columns: minmax(380px, 0.82fr) minmax(0, 1.85fr) minmax(0, 0.78fr);
      height: min(100svh, 900px);
      min-height: 640px;
    }

    .left {
      padding: 48px 44px;
    }

    .hero-band h1 :global(.line) {
      font-size: clamp(32px, 2.9vw, 44px);
    }

    .wide,
    .phone {
      aspect-ratio: auto;
    }

    .window {
      inset: 50% 3% auto 3%;
      transform: translateY(-50%);
    }

    .device {
      inset: 5% 3% -18%;
    }
  }
</style>
