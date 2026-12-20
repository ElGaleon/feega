<script lang="ts">
  import { onMount } from 'svelte';
  import { FRAMES, PAGE_HTML, TITLE_AFTER, TITLE_BEFORE, editsAt, FINAL_EDITS, Pick, type Edits } from './design-page';

  const FRAME_GAP = 32;
  const CANVAS_PAD = 24;
  const MOBILE_SCALE = 0.55;
  const PAN_START = 0.2;
  const PAN_END = 0.9;
  const CAPTION_ROOM = 64;
  const MOBILE_QUERY = '(max-width: 899px)';

  let frames: HTMLIFrameElement[] = $state([]);
  let pick = $state(Pick.None);
  let canvas: HTMLDivElement;
  let scale = $state(0.35);
  let visible = $state(600);

  const apply = (doc: Document, edits: Edits, k: number): void => {
    const root = doc.documentElement;
    root.style.setProperty('--k', String(k));
    root.toggleAttribute('data-btn', edits.button);
    root.toggleAttribute('data-layout', edits.layout);
    root.setAttribute('data-sel', edits.pick);

    const title = doc.querySelector('.fl-hero-centered .title');
    if (title) {
      title.textContent = edits.text ? TITLE_AFTER : TITLE_BEFORE;
    }
  };

  onMount(() => {
    const scene = document.getElementById('design')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.matchMedia(MOBILE_QUERY);
    const tallest = Math.max(...FRAMES.map((f) => f.height));
    const widest = FRAMES.reduce((sum, f) => sum + f.width, 0);
    let frame = 0;
    let last = '';
    let touched = false;

    const fit = () => {
      const byHeight = (canvas.clientHeight - CAPTION_ROOM - CANVAS_PAD) / tallest;
      const byWidth = (canvas.clientWidth - CANVAS_PAD * 2 - FRAME_GAP * (FRAMES.length - 1)) / widest;
      scale = mobile.matches ? MOBILE_SCALE : Math.min(byHeight, byWidth);
      visible = canvas.clientHeight - CAPTION_ROOM;
    };

    const pan = (p: number) => {
      if (!mobile.matches || touched) {
        return;
      }

      const t = Math.min(Math.max((p - PAN_START) / (PAN_END - PAN_START), 0), 1);
      canvas.scrollLeft = t * (canvas.scrollWidth - canvas.clientWidth);
    };

    const watch = new ResizeObserver(fit);
    watch.observe(canvas);
    fit();
    canvas.addEventListener('pointerdown', () => (touched = true), { once: true });

    const tick = () => {
      frame = requestAnimationFrame(tick);

      const p = reduced ? 1 : parseFloat(getComputedStyle(scene).getPropertyValue('--p')) || 0;
      pan(p);
      const edits = reduced ? FINAL_EDITS : editsAt(p);
      const key = `${edits.pick}${edits.text}${edits.button}${edits.layout}${frames.length}${frames.map((f) => f?.contentDocument?.readyState).join()}`;
      if (key === last) {
        return;
      }

      last = key;
      pick = edits.pick;

      for (const el of frames) {
        const doc = el?.contentDocument;
        if (doc && doc.readyState === 'complete') {
          const scale = el.getBoundingClientRect().width / el.offsetWidth;
          apply(doc, edits, 1 / Math.max(scale, 0.2));
        }
      }
    };

    tick();

    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  });
</script>

<div class="canvas" bind:this={canvas} style="--s: {scale}; --vis: {visible}px">
  <div class="row">
    {#each FRAMES as frame, i (frame.label)}
      <figure class="frame f{i}" style="--w: {frame.width}; --h: {frame.height}">
        <figcaption>
          {frame.label}
          {#if pick}<i class="chip">{pick}</i>{/if}
        </figcaption>
        <div class="screen">
          <iframe bind:this={frames[i]} title="{frame.label} preview" srcdoc={PAGE_HTML} tabindex="-1" scrolling="no"></iframe>
        </div>
      </figure>
    {/each}
  </div>
</div>

<style>
  .canvas {
    display: grid;
    place-items: center;
    min-width: 0;
    overflow: hidden;
    background-color: #101010;
    background-image: radial-gradient(rgba(255, 255, 255, 0.12) 1.5px, transparent 1.5px);
    background-size: 24px 24px;
  }

  .row {
    display: flex;
    align-items: flex-start;
    gap: 32px;
    padding: 0 24px;
    transform: scale(calc(1 + var(--p) * 0.025));
    transform-origin: 50% 50%;
  }

  .frame {
    display: grid;
    gap: 10px;
    margin: 0;
  }

  figcaption {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 22px;
    font-family: var(--sx-font);
    font-size: 13px;
    color: rgba(255, 255, 255, 0.6);
  }

  .chip {
    padding: 2px 8px;
    border-radius: 999px;
    background: #2f6bff;
    color: #fff;
    font-size: 12px;
    font-style: normal;
  }

  .screen {
    width: calc(var(--w) * var(--s) * 1px);
    height: min(calc(var(--h) * var(--s) * 1px), var(--vis));
    overflow: hidden;
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }

  iframe {
    display: block;
    width: calc(var(--w) * 1px);
    height: calc(var(--h) * 1px);
    border: 0;
    pointer-events: none;
    transform: scale(var(--s));
    transform-origin: 0 0;
  }

  @media (max-width: 899px) {
    .canvas {
      place-items: center start;
      overflow-x: auto;
      overflow-y: hidden;
      overscroll-behavior-x: contain;
      scrollbar-width: none;
    }

    .row {
      transform: none;
      padding: 0 24px;
    }

    .row::after {
      content: '';
      flex: none;
      width: 1px;
    }
  }
</style>
