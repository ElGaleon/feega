<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import Mic from '@lucide/svelte/icons/mic';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Undo2 from '@lucide/svelte/icons/undo-2';
  import Redo2 from '@lucide/svelte/icons/redo-2';
  import RotateCw from '@lucide/svelte/icons/rotate-cw';
  import PanelRight from '@lucide/svelte/icons/panel-right';
  import Share2 from '@lucide/svelte/icons/share-2';
  import ModeSwitch from '../../../../../inspect/src/webview/ModeSwitch.svelte';
  import { Mode, type Palette, type Pick } from '../../../../../inspect/src/messages';
  import { ElementTab } from '../../../../../inspect/src/webview/tabs';
  import type { Row } from '../../../../../inspect/src/webview/controls';
  import { scopedTheme } from './real/scope-theme';

  const theme = scopedTheme();
  const NOOP = () => undefined;

  const INITIAL_STYLES: Record<string, string> = {
    display: 'inline-flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    gap: '8px',
    width: '176px',
    height: '40px',
    'padding-top': '10px',
    'padding-right': '18px',
    'padding-bottom': '10px',
    'padding-left': '18px',
    'margin-top': '0px',
    'margin-right': '0px',
    'margin-bottom': '0px',
    'margin-left': '0px',
    'font-family': 'BDO Grotesk, sans-serif',
    'font-size': '12.5px',
    'font-weight': '600',
    'line-height': '16px',
    'letter-spacing': '-0.02em',
    'text-align': 'center',
    color: 'rgb(255, 255, 255)',
    'background-color': 'rgb(47, 107, 255)',
    'border-top-left-radius': '999px',
    'border-top-right-radius': '999px',
    'border-bottom-right-radius': '999px',
    'border-bottom-left-radius': '999px',
    'border-top-width': '0px',
    'border-right-width': '0px',
    'border-bottom-width': '0px',
    'border-left-width': '0px',
    opacity: '1'
  };

  const PALETTE: Palette = {
    document: ['#2f6bff', '#ff5100', '#181411', '#f7f4ee', '#ffffff'],
    tokens: [
      { name: '--accent', value: '#2f6bff' },
      { name: '--brand', value: '#ff5100' },
      { name: '--ink', value: '#181411' }
    ],
    fonts: ['BDO Grotesk', 'Instrument Serif', 'Fragment Mono'],
    missing: []
  };

  const BREAKPOINT_ITEMS = [
    { id: 'auto', label: 'auto · 1440px' },
    { id: 'md', label: 'tablet · 768px' },
    { id: 'sm', label: 'phone · 390px' }
  ];

  let styles = $state<Record<string, string>>({ ...INITIAL_STYLES });
  let RealProps = $state.raw<Component<any> | null>(null);
  let RealTabs = $state.raw<Component<any> | null>(null);
  let RealCrumbs = $state.raw<Component<any> | null>(null);
  let RealBp = $state.raw<Component<any> | null>(null);

  const pick = $derived<Pick>({
    source: { file: 'src/lib/Hero.svelte', line: 24, col: 4 },
    component: { file: 'src/lib/Hero.svelte', line: 1, col: 1 },
    tag: 'button',
    rect: { x: 420, y: 310, width: 176, height: 40 },
    styles,
    classes: 'cta primary',
    rem: 16,
    viewport: 1440,
    ownText: true,
    inlineText: true,
    elements: 1,
    name: 'button.cta',
    parentWidth: 720,
    instances: 2,
    instanceIndex: 0,
    usage: { index: 0, count: 2 },
    classCount: 2,
    ancestors: [
      { source: { file: 'src/routes/+page.svelte', line: 4, col: 2 }, name: 'main' },
      { source: { file: 'src/lib/Hero.svelte', line: 8, col: 2 }, name: 'Hero' }
    ],
    inner: 'shop edition 04',
    rendered: 'shop edition 04'
  });

  const applyRow = (row: Row, value: string): void => {
    const key = row.reads?.[0];
    if (!key || !value) {
      return;
    }

    styles = { ...styles, [key]: value };
  };

  const buttonStyle = $derived(
    [
      `background:${styles['background-color']}`,
      `color:${styles['color']}`,
      `border-radius:${styles['border-top-left-radius']}`,
      `font-size:${styles['font-size']}`,
      `font-weight:${styles['font-weight']}`,
      `padding:${styles['padding-top']} ${styles['padding-right']} ${styles['padding-bottom']} ${styles['padding-left']}`
    ].join(';')
  );

  onMount(async () => {
    const [propsMod, tabsMod, crumbsMod, bpMod] = await Promise.all([
      import('../../../../../inspect/src/webview/Properties.svelte'),
      import('../../../../../inspect/src/webview/ElementTabs.svelte'),
      import('../../../../../inspect/src/webview/Breadcrumb.svelte'),
      import('../../../../../inspect/src/webview/BreakpointBar.svelte')
    ]);
    RealProps = propsMod.default;
    RealTabs = tabsMod.default;
    RealCrumbs = crumbsMod.default;
    RealBp = bpMod.default;
  });
</script>

<svelte:head>
  {@html `<style data-real-ui>${theme}</style>`}
</svelte:head>

<article class="box">
  <header class="card-head">
    <h3>design by hand.</h3>
    <p>click any element on your running app and edit layout, spacing, type, and color — every change writes straight to code.</p>
  </header>

  <div class="editor rui">
    <header class="topbar" aria-hidden="true">
      <div class="tb-left">
        <img class="tb-logo" src="/site/favicon.svg" alt="" width="15" height="15" />
        <span class="tb-url">
          <i class="live-dot"></i>
          <span>/atelier</span>
          <RotateCw size={10} />
        </span>
      </div>
      <div class="tb-right">
        <span class="tb-peers"><i class="pa p1">A</i><i class="pa p2">S</i></span>
        <span class="tb-btn"><Share2 size={10} />Share</span>
        <span class="tb-btn primary">Publish</span>
        <span class="tb-side on"><PanelRight size={12} /></span>
      </div>
    </header>

    <div class="workspace">
      <div class="canvas">
        <div class="artboard">
          <div class="art-meta" aria-hidden="true">
            <span class="art-label">Desktop 1440</span>
            <span class="art-dim">1440 × 900</span>
          </div>

          <div class="page">
            <div class="page-nav" aria-hidden="true">
              <span class="wordmark">AUREL</span>
              <span class="nav-items">
                <span>Fragrances</span>
                <span>Atelier</span>
                <span>Journal</span>
              </span>
              <span class="bag">Bag (2)</span>
            </div>

            <div class="page-hero">
              <div class="page-copy">
                <span class="kicker">EDITION 04 · GRASSE</span>
                <h4>Botanical scent, distilled by hand.</h4>
                <p class="sub">Cold-pressed bergamot, smoked vetiver, and cedarwood — numbered runs refilled for life.</p>

                <div class="cta-row">
                  <div class="selected">
                    <span class="tag">button.cta <em>176×40</em></span>
                    <span class="cta-btn" style={buttonStyle}>shop edition 04</span>
                    <i class="h tl"></i><i class="h tr"></i><i class="h bl"></i><i class="h br"></i>
                  </div>
                  <span class="ghost-btn">notes</span>
                </div>

                <div class="provenance" aria-hidden="true">
                  <span><b>4.9 ★</b> 418 reviews</span>
                  <span>·</span>
                  <span>100% organic</span>
                </div>
              </div>

              <div class="bottle-card" aria-hidden="true">
                <div class="bottle">
                  <div class="cap"></div>
                  <div class="neck"></div>
                  <div class="glass">
                    <div class="glint"></div>
                    <div class="label">
                      <span class="lbl-brand">AUREL</span>
                      <span class="lbl-num">N° 04</span>
                      <span class="lbl-notes">Cedar · Vetiver</span>
                      <span class="lbl-vol">50 ML · EDP</span>
                    </div>
                  </div>
                </div>
                <div class="bottle-foot">
                  <span>N° 04 Eau de Parfum</span>
                  <b>$94</b>
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer class="strip" aria-hidden="true">
          <span class="pill accent"><Mic size={11} />Talk</span>
          <span class="pill"><Sparkles size={11} />Ask</span>
          <span class="sep"></span>
          <ModeSwitch mode={Mode.Design} onmode={NOOP} />
          <span class="sep"></span>
          <span class="ico"><Undo2 size={11} /></span>
          <span class="ico"><Redo2 size={11} /></span>
        </footer>
      </div>

      <aside class="sidebar" aria-label="Feega manual design properties sidebar">
        {#if RealTabs}
          <RealTabs value={ElementTab.Style} issues={0} changes={2} onPage={true} onpick={NOOP} />
        {/if}

        <div class="what">
          {#if RealCrumbs}
            <RealCrumbs {pick} onselect={NOOP} />
          {/if}
          <span class="where">in Hero.svelte · <u>Hero.svelte:24</u> · Copy for agent</span>
        </div>

        {#if RealBp}
          <RealBp badge="editing: auto · 1440px" items={BREAKPOINT_ITEMS} choice="auto" onchoose={NOOP} />
        {/if}

        <div class="scope" aria-hidden="true">
          <span class="on">This element</span>
          <span>All .cta (2)</span>
        </div>

        <div class="props-scroll">
          {#if RealProps}
            <RealProps
              {pick}
              palette={PALETTE}
              device="Desktop"
              onpreview={applyRow}
              onchange={applyRow}
              onsavevar={NOOP}
              onhint={NOOP}
              onfont={NOOP}
              onfontreplace={NOOP}
              onfontload={NOOP}
              onnotice={NOOP}
            />
          {/if}
        </div>
      </aside>
    </div>
  </div>
</article>

<style>
  .box {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 18px;
    min-height: 0;
    height: 100%;
    padding: 22px;
    border-radius: 16px;
    background: #111;
    font-family: var(--sx-font);
  }

  .card-head {
    display: grid;
    gap: 6px;
  }

  h3 {
    margin: 0;
    font-size: 24px;
    font-weight: 400;
    font-variation-settings: 'wght' 400;
    letter-spacing: -0.04em;
    line-height: 1.08;
    color: var(--site-ink);
  }

  .card-head p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.45;
    color: color-mix(in srgb, var(--site-ink) 65%, transparent);
  }

  .editor {
    display: grid;
    grid-template-rows: 38px minmax(0, 1fr);
    height: 540px;
    overflow: hidden;
    border-radius: 12px;
    background: var(--ui-canvas-bg, #19191b);
  }

  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 10px;
    border-bottom: 1px solid var(--ui-divider);
    background: var(--ui-panel);
  }

  .tb-left,
  .tb-right {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .tb-logo {
    flex: none;
    border-radius: 4px;
  }

  .tb-url {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    background: var(--ui-input);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: var(--ui-text-2);
    white-space: nowrap;
  }

  .live-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #30d158;
  }

  .tb-peers {
    display: none;
    align-items: center;
  }

  .pa {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border: 1.5px solid var(--ui-panel);
    border-radius: 50%;
    font-style: normal;
    font-size: 9px;
    font-weight: 600;
    color: #fff;
  }

  .pa + .pa {
    margin-left: -6px;
  }

  .p1 {
    background: #2f6bff;
  }

  .p2 {
    background: #ff5100;
  }

  .tb-btn {
    display: none;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 9px;
    border-radius: 6px;
    background: var(--ui-input);
    color: var(--ui-text);
    font-size: 10.5px;
    font-weight: 500;
    white-space: nowrap;
  }

  .tb-btn.primary {
    display: inline-flex;
    background: #2f6bff;
    color: #fff;
  }

  .tb-side {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    color: var(--ui-text-2);
  }

  .tb-side.on {
    background: var(--ui-input);
    color: var(--ui-text);
  }

  .workspace {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 224px minmax(0, 1fr);
    min-height: 0;
  }

  .canvas {
    position: relative;
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    padding: 16px 14px 54px 14px;
    overflow: hidden;
    background-color: var(--ui-canvas-bg, #1c1c1e);
    background-image: radial-gradient(var(--ui-canvas-dot, rgba(255, 255, 255, 0.14)) 1px, transparent 1px);
    background-size: 18px 18px;
  }

  .artboard {
    display: grid;
    gap: 6px;
    width: 100%;
    max-width: 420px;
  }

  .art-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2px;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    color: rgba(255, 255, 255, 0.48);
  }

  .art-label {
    color: rgba(255, 255, 255, 0.72);
  }

  .page {
    overflow: hidden;
    border-radius: 12px;
    background: #f7f4ee;
    color: #181411;
    font-family: var(--sx-font);
    box-shadow: 0 26px 64px rgba(0, 0, 0, 0.52);
  }

  .page-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid rgba(24, 20, 17, 0.08);
    font-size: 9.5px;
    color: rgba(24, 20, 17, 0.62);
  }

  .wordmark {
    font-family: 'Instrument Serif', serif;
    font-size: 14px;
    letter-spacing: 0.14em;
    color: #181411;
  }

  .nav-items {
    display: flex;
    gap: 10px;
  }

  .bag {
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(24, 20, 17, 0.06);
    color: #181411;
    font-weight: 500;
  }

  .page-hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 118px;
    gap: 12px;
    align-items: stretch;
    padding: 16px 14px 18px;
  }

  .page-copy {
    display: grid;
    align-content: center;
    gap: 8px;
    min-width: 0;
  }

  .kicker {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 8px;
    letter-spacing: 0.07em;
    color: #c84a14;
  }

  .page h4 {
    margin: 0;
    font-family: 'Instrument Serif', serif;
    font-variation-settings: normal;
    font-size: 26px;
    font-weight: 400;
    letter-spacing: -0.02em;
    line-height: 0.98;
    color: #181411;
  }

  .sub {
    margin: 0;
    font-size: 10.5px;
    line-height: 1.4;
    color: rgba(24, 20, 17, 0.64);
  }

  .cta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px;
    margin-top: 16px;
  }

  .selected {
    position: relative;
    display: inline-flex;
    outline: 1.5px solid #2f6bff;
    outline-offset: 3px;
    border-radius: 4px;
  }

  .tag {
    position: absolute;
    bottom: calc(100% + 7px);
    left: -3px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px;
    border-radius: 5px;
    background: #2f6bff;
    color: #fff;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    white-space: nowrap;
  }

  .tag em {
    font-style: normal;
    opacity: 0.78;
  }

  .cta-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
    white-space: nowrap;
    transition: all 0.2s ease;
  }

  .ghost-btn {
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 0 12px;
    border: 1px solid rgba(24, 20, 17, 0.16);
    border-radius: 999px;
    font-size: 11.5px;
    color: rgba(24, 20, 17, 0.72);
    white-space: nowrap;
  }

  .provenance {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    font-size: 10px;
    color: rgba(24, 20, 17, 0.56);
  }

  .provenance b {
    color: #181411;
    font-weight: 600;
  }

  .bottle-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 8px 8px;
    border-radius: 9px;
    background: radial-gradient(circle at 50% 35%, #463223 0%, #1d1510 78%);
    color: #f7f4ee;
  }

  .bottle {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .cap {
    width: 22px;
    height: 18px;
    border-radius: 3px 3px 1px 1px;
    background: linear-gradient(90deg, #12100e 0%, #342f2a 45%, #110f0d 100%);
  }

  .neck {
    width: 14px;
    height: 6px;
    background: linear-gradient(90deg, #8b6a48, #d2ae82, #6f5234);
  }

  .glass {
    position: relative;
    display: grid;
    place-items: center;
    width: 64px;
    height: 88px;
    border-radius: 11px 11px 6px 6px;
    background: linear-gradient(125deg, #b86c2f 0%, #6d3411 52%, #3a1a07 100%);
    box-shadow: inset 0 2px 6px rgba(255, 226, 188, 0.35), 0 12px 24px rgba(0, 0, 0, 0.5);
  }

  .glint {
    position: absolute;
    top: 8px;
    left: 7px;
    bottom: 8px;
    width: 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(255, 240, 214, 0.45), rgba(255, 240, 214, 0.04));
  }

  .label {
    display: grid;
    gap: 1.5px;
    width: 46px;
    padding: 6px 4px;
    border-radius: 2px;
    background: #f5efe4;
    color: #181411;
    text-align: center;
  }

  .lbl-brand {
    font-family: 'Instrument Serif', serif;
    font-size: 7.5px;
    letter-spacing: 0.14em;
  }

  .lbl-num {
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .lbl-notes {
    font-size: 5.5px;
    color: #6b5f52;
  }

  .lbl-vol {
    margin-top: 1px;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 4.8px;
    color: #8a7f72;
  }

  .bottle-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 5px 6px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 8px;
    color: rgba(247, 244, 238, 0.85);
  }

  .bottle-foot b {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 8.5px;
    color: #fff;
  }

  .h {
    position: absolute;
    width: 6px;
    height: 6px;
    border: 1.5px solid #2f6bff;
    border-radius: 1.5px;
    background: #fff;
  }

  .tl {
    top: -6px;
    left: -6px;
  }

  .tr {
    top: -6px;
    right: -6px;
  }

  .bl {
    bottom: -6px;
    left: -6px;
  }

  .br {
    right: -6px;
    bottom: -6px;
  }

  .strip {
    --mode-segment: 24px;
    --mode-height: 24px;
    position: absolute;
    right: 10px;
    bottom: 10px;
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 20px);
    padding: 3px 5px;
    border: 1px solid var(--ui-divider);
    border-radius: 999px;
    background: var(--ui-panel);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
    pointer-events: none;
  }

  .strip :global(.track button span),
  .strip :global(.track .thumb) {
    display: none;
  }

  .strip :global(.track) {
    padding: 0;
    gap: 2px;
    background: none;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 8px;
    border-radius: 999px;
    background: var(--ui-input);
    color: var(--ui-text);
    font-size: 10.5px;
    font-weight: 500;
  }

  .pill.accent {
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  .sep {
    width: 1px;
    height: 14px;
    background: var(--ui-divider);
  }

  .ico {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    color: var(--ui-text-3);
  }

  .sidebar {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border-top: 1px solid var(--ui-divider);
    background: var(--ui-panel);
  }

  .what {
    display: grid;
    gap: 4px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--ui-divider);
  }

  .where {
    font-size: 11px;
    color: var(--ui-text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .where u {
    color: var(--ui-text-2);
    text-decoration-color: rgba(255, 255, 255, 0.25);
  }

  .scope {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
    margin: 8px 12px 4px;
    padding: 2px;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-input);
    font-size: 11px;
    text-align: center;
    color: var(--ui-text-2);
  }

  .scope span {
    padding: 4px 6px;
    border-radius: 3px;
  }

  .scope .on {
    background: var(--ui-panel);
    color: var(--ui-text);
    font-weight: 500;
  }

  .props-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding-bottom: 12px;
  }

  @media (min-width: 560px) {
    .tb-peers,
    .tb-btn {
      display: inline-flex;
    }

    .workspace {
      grid-template-columns: minmax(0, 1fr) 264px;
      grid-template-rows: 1fr;
    }

    .editor {
      height: 500px;
    }

    .canvas {
      padding: 18px 14px 56px 14px;
    }

    .sidebar {
      border-top: 0;
      border-left: 1px solid var(--ui-divider);
    }
  }

  @media (min-width: 1100px) {
    .editor {
      min-height: 0;
      height: 100%;
    }

    .workspace {
      grid-template-columns: minmax(0, 1fr) 280px;
    }
  }
</style>
