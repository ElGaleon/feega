<script lang="ts">
  import { onMount } from 'svelte';
  import { FRAMES, PAGE_HTML, TITLE_AFTER, TITLE_BEFORE, editsAt, FINAL_EDITS, Pick, type Edits } from './design-page';

  let frames: HTMLIFrameElement[] = $state([]);
  let pick = $state(Pick.None);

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
    let frame = 0;
    let last = '';

    const tick = () => {
      frame = requestAnimationFrame(tick);

      const p = reduced ? 1 : parseFloat(getComputedStyle(scene).getPropertyValue('--p')) || 0;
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

    return () => cancelAnimationFrame(frame);
  });
</script>

<div class="canvas">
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
    --s: calc(0.35 + var(--p) * 0.04);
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
    padding-top: 40px;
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
    height: calc(var(--h) * var(--s) * 1px);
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
      --s: 0.7;
    }

    .f0,
    .f1 {
      display: none;
    }
  }
</style>
