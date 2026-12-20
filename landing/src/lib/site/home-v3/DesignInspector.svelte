<script lang="ts">
  import { onMount } from 'svelte';
  import AlignCenter from '@lucide/svelte/icons/align-center';
  import AlignLeft from '@lucide/svelte/icons/align-left';
  import AlignRight from '@lucide/svelte/icons/align-right';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import { EDITOR_CLASS } from './design/editor-theme';
  import { editsAt, FINAL_EDITS, Pick, type Edits } from './design-page';

  const TARGET_OF: Record<Pick, { tag: string; file: string; weight: string; size: string }> = {
    [Pick.None]: { tag: 'section.hero', file: 'Hero.svelte:14', weight: '600', size: '52px' },
    [Pick.Heading]: { tag: 'h1.title', file: 'Hero.svelte:18', weight: '600', size: '56px' },
    [Pick.Button]: { tag: 'button.cta', file: 'Hero.svelte:24', weight: '500', size: '15px' },
    [Pick.Layout]: { tag: 'div.inner', file: 'Hero.svelte:15', weight: '500', size: '16px' }
  };

  let edits = $state<Edits>(FINAL_EDITS);

  const target = $derived(TARGET_OF[edits.pick]);
  const fill = $derived(edits.button ? '#2f6bff' : '#ff5100');
  const radius = $derived(edits.button ? '10px' : '999px');
  const align = $derived(edits.layout ? 'start' : 'center');
  const diff = $derived(
    edits.layout
      ? 'align-items: flex-start;'
      : edits.button
        ? 'background: #2f6bff;'
        : edits.text
          ? 'text: "scent, made for you."'
          : 'padding: 64px 24px;'
  );

  onMount(() => {
    const scene = document.getElementById('design');
    if (!scene) {
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      edits = FINAL_EDITS;
      return;
    }

    let frame = 0;
    let last = '';

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const p = parseFloat(getComputedStyle(scene).getPropertyValue('--p')) || 0;
      const next = editsAt(p);
      const key = `${next.pick}${next.text}${next.button}${next.layout}`;
      if (key === last) {
        return;
      }

      last = key;
      edits = next;
    };

    tick();

    return () => cancelAnimationFrame(frame);
  });
</script>

<aside class="inspector {EDITOR_CLASS}" aria-label="manual visual design inspector">
  <header class="bar">
    <span class="title"><SlidersHorizontal size={13} />Design</span>
    <span class="badge">manual</span>
  </header>

  <div class="body">
    <div class="selection">
      <span class="crumb">{target.tag}</span>
      <span class="source">{target.file}</span>
    </div>

    <div class="group" class:active={edits.pick === Pick.Layout}>
      <span class="label">Layout</span>
      <div class="row">
        <span class="field"><em>dir</em><b>column</b></span>
        <span class="field"><em>gap</em><b>16px</b></span>
      </div>
      <div class="align" aria-hidden="true">
        <span class:on={align === 'start'}><AlignLeft size={13} /></span>
        <span class:on={align === 'center'}><AlignCenter size={13} /></span>
        <span><AlignRight size={13} /></span>
      </div>
    </div>

    <div class="group" class:active={edits.pick === Pick.Heading}>
      <span class="label">Typography</span>
      <div class="field full"><em>font</em><b>BDO Grotesk</b></div>
      <div class="row">
        <span class="field"><em>wght</em><b>{target.weight}</b></span>
        <span class="field"><em>size</em><b>{target.size}</b></span>
      </div>
    </div>

    <div class="group" class:active={edits.pick === Pick.Button}>
      <span class="label">Fill &amp; Radius</span>
      <div class="row">
        <span class="field"><i class="swatch" style="background: {fill}"></i><b>{fill}</b></span>
        <span class="field"><em>r</em><b>{radius}</b></span>
      </div>
    </div>

    <div class="group">
      <span class="label">Spacing</span>
      <div class="row">
        <span class="field"><em>pad</em><b>16 / 24</b></span>
        <span class="field"><em>max</em><b>720px</b></span>
      </div>
    </div>
  </div>

  <footer class="code-foot">
    <span class="diff-label">writes straight to code</span>
    <code>+ {diff}</code>
  </footer>
</aside>

<style>
  .inspector {
    display: none;
    flex-direction: column;
    min-height: 0;
    padding-top: var(--site-bar-top, 56px);
    border-left: 1px solid rgba(255, 255, 255, 0.08);
    background: var(--ui-panel);
    color: var(--ui-text);
    font-family: var(--vscode-font-family);
    font-size: var(--ui-text-sm);
    user-select: none;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 40px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-divider);
  }

  .title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-weight: 600;
    color: var(--ui-text);
  }

  .badge {
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(47, 107, 255, 0.18);
    color: #8ab0ff;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.03em;
  }

  .body {
    display: grid;
    align-content: start;
    gap: 14px;
    flex: 1;
    padding: 14px;
    overflow: hidden;
  }

  .selection {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid rgba(47, 107, 255, 0.35);
    border-radius: 8px;
    background: rgba(47, 107, 255, 0.1);
  }

  .crumb {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 11.5px;
    font-weight: 600;
    color: #8ab0ff;
  }

  .source {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: var(--ui-text-3);
  }

  .group {
    display: grid;
    gap: 8px;
    padding: 10px;
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.02);
    transition: border-color 0.2s ease, background 0.2s ease;
  }

  .group.active {
    border-color: rgba(47, 107, 255, 0.45);
    background: rgba(47, 107, 255, 0.06);
  }

  .label {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--ui-text-3);
  }

  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }

  .field {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 8px;
    border-radius: 6px;
    background: var(--ui-input);
    font-size: 11.5px;
  }

  .field.full {
    width: 100%;
    box-sizing: border-box;
  }

  .field em {
    font-style: normal;
    color: var(--ui-text-3);
    font-size: 10.5px;
  }

  .field b {
    font-weight: 500;
    color: var(--ui-text);
    font-variant-numeric: tabular-nums;
  }

  .swatch {
    width: 12px;
    height: 12px;
    flex: none;
    border-radius: 3px;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.2);
    transition: background 0.25s ease;
  }

  .align {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    padding: 2px;
    border-radius: 7px;
    background: var(--ui-input);
  }

  .align span {
    display: grid;
    place-items: center;
    height: 24px;
    border-radius: 5px;
    color: var(--ui-text-3);
  }

  .align span.on {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  .code-foot {
    display: grid;
    gap: 6px;
    padding: 12px 14px 14px;
    border-top: 1px solid var(--ui-divider);
  }

  .diff-label {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ui-text-3);
  }

  code {
    display: block;
    overflow: hidden;
    padding: 6px 8px;
    border-radius: 6px;
    background: rgba(48, 209, 88, 0.1);
    color: #5ee683;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (min-width: 1120px) {
    .inspector {
      display: flex;
    }
  }
</style>
