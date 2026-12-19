<script lang="ts">
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import X from '@lucide/svelte/icons/x';
  import { ViewKind, type ViewResult } from '../views-model';

  type Props = { view: ViewResult; busy: boolean; onrefresh: () => void; onclose: () => void };

  let { view, busy, onrefresh, onclose }: Props = $props();

  const TICK_MS = 1000;
  const MINUTE_S = 60;
  const CHART = { w: 720, h: 260, left: 40, right: 16, top: 16, bottom: 28 };
  const Y_TICKS = 4;

  let now = $state(Date.now());
  let hovered = $state<number | null>(null);
  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), TICK_MS);
    return () => clearInterval(timer);
  });

  const ago = $derived.by(() => {
    const seconds = Math.max(0, Math.round((now - view.at) / 1000));
    return seconds < MINUTE_S ? `${seconds}s ago` : `${Math.floor(seconds / MINUTE_S)}m ago`;
  });

  const columns = $derived(Object.keys(view.rows[0] ?? {}));
  const label = (key: string) => key.replaceAll('_', ' ');
  const cell = (value: unknown) => (value === null || value === undefined ? '' : typeof value === 'number' ? value.toLocaleString() : String(value));
  const isNumber = (value: unknown) => typeof value === 'number';

  const big = $derived(view.rows[0] ? Object.entries(view.rows[0])[0] : null);

  const points = $derived.by(() => {
    const [xKey, yKey] = columns;
    const values = view.rows.map((row) => Number(row[yKey] ?? 0));
    const top = Math.max(1, ...values);
    const step = (CHART.w - CHART.left - CHART.right) / Math.max(1, values.length - 1);
    const high = Math.ceil(top / Y_TICKS) * Y_TICKS;
    return values.map((value, i) => ({ x: CHART.left + i * step, y: CHART.top + (1 - value / high) * (CHART.h - CHART.top - CHART.bottom), value, name: String(view.rows[i][xKey] ?? ''), high }));
  });

  const line = $derived(points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' '));
  const floor = CHART.h - CHART.bottom;
  const area = $derived(points.length ? `${line} L${points[points.length - 1].x},${floor} L${points[0].x},${floor} Z` : '');
  const ticks = $derived(Array.from({ length: Y_TICKS + 1 }, (_, i) => ({ y: CHART.top + (i / Y_TICKS) * (floor - CHART.top), text: points[0] ? Math.round(points[0].high * (1 - i / Y_TICKS)) : 0 })));
  const shortDay = (name: string) => name.slice(5);
</script>

<section class="panel" data-testid="view-panel" data-kind={view.kind}>
  <header>
    <h2>{view.title}</h2>
    <span class="meta" data-testid="view-updated">Updated {ago}</span>
    <button type="button" class="icon" class:spin={busy} title="Refresh" aria-label="Refresh" data-testid="view-refresh" onclick={onrefresh}><RefreshCw size={14} /></button>
    <button type="button" class="icon" title="Close" aria-label="Close" onclick={onclose}><X size={14} /></button>
  </header>

  <div class="body">
    {#if view.error}
      <p class="error" data-testid="view-error">{view.error}</p>
    {:else if view.kind === ViewKind.Number && big}
      <div class="number" data-testid="view-number"><span class="value">{cell(big[1])}</span><span class="cap">{label(big[0])}</span></div>
    {:else if view.kind === ViewKind.Chart}
      <div class="chart" data-testid="view-chart">
        <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} role="img" aria-label={view.title} onpointerleave={() => (hovered = null)}>
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ui-accent)" stop-opacity="0.28" /><stop offset="1" stop-color="var(--ui-accent)" stop-opacity="0" /></linearGradient>
          </defs>
          {#each ticks as tick (tick.y)}
            <line x1={CHART.left} x2={CHART.w - CHART.right} y1={tick.y} y2={tick.y} class="grid" />
            <text x={CHART.left - 8} y={tick.y + 4} class="axis" text-anchor="end">{tick.text}</text>
          {/each}
          <path d={area} fill="url(#fill)" />
          <path d={line} class="stroke" />
          {#each points as p, i (i)}
            {#if i % 2 === 0 || i === points.length - 1}<text x={p.x} y={CHART.h - 8} class="axis" text-anchor="middle">{shortDay(p.name)}</text>{/if}
            <circle cx={p.x} cy={p.y} r={hovered === i ? 5 : 3} class="dot" onpointerenter={() => (hovered = i)} role="presentation" />
          {/each}
          {#if hovered !== null}
            {@const p = points[hovered]}
            <g class="tip" transform={`translate(${Math.min(Math.max(p.x, 60), CHART.w - 60)},${Math.max(p.y - 14, 18)})`}>
              <rect x="-52" y="-16" width="104" height="22" rx="4" /><text y="-1" text-anchor="middle">{p.name}: {p.value}</text>
            </g>
          {/if}
        </svg>
      </div>
    {:else}
      <div class="scroll">
        <table data-testid="view-table">
          <thead><tr>{#each columns as c (c)}<th class:num={isNumber(view.rows[0][c])}>{label(c)}</th>{/each}</tr></thead>
          <tbody>
            {#each view.rows as row, i (i)}
              <tr>{#each columns as c (c)}<td class:num={isNumber(row[c])} class:flag={c === 'status' && row[c] !== 'ok'}>{cell(row[c])}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>

<style>
  .panel {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    background: var(--vscode-editor-background);
    color: var(--ui-text);
    font-size: var(--ui-text-md);
  }

  header {
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    height: var(--ui-header-h);
    padding: 0 var(--ui-space-4);
    border-bottom: 1px solid var(--ui-divider);
  }

  h2 {
    margin: 0;
    margin-right: auto;
    font-size: var(--ui-text-md);
    font-weight: 600;
  }

  .meta {
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    font-variant-numeric: tabular-nums;
  }

  .icon {
    display: grid;
    place-items: center;
    width: var(--ui-hit);
    height: var(--ui-hit);
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-md);
    background: none;
    color: var(--ui-text-2);
    cursor: pointer;
  }

  .icon:hover {
    background: var(--ui-input-hover);
    color: var(--ui-text);
  }

  .spin :global(svg) {
    animation: turn 0.8s linear infinite;
  }

  @keyframes turn {
    to {
      transform: rotate(360deg);
    }
  }

  .body {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: var(--ui-space-6);
  }

  .scroll {
    overflow: auto;
    border: 1px solid var(--ui-divider);
    border-radius: var(--ui-radius-lg);
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 9px var(--ui-space-4);
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid var(--ui-divider);
  }

  th {
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    font-weight: 500;
    text-transform: capitalize;
    background: var(--ui-input);
  }

  tr:last-child td {
    border-bottom: 0;
  }

  tbody tr:hover {
    background: var(--ui-input);
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .flag {
    color: var(--ui-orange);
  }

  .number {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-2);
    padding: var(--ui-space-8) 0;
  }

  .value {
    color: var(--ui-accent);
    font-size: 96px;
    font-weight: 600;
    letter-spacing: -0.05em;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .cap {
    color: var(--ui-text-2);
    text-transform: capitalize;
  }

  .chart {
    max-width: 880px;
  }

  svg {
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .grid {
    stroke: var(--ui-divider);
  }

  .axis {
    fill: var(--ui-text-3);
    font-size: 11px;
  }

  .stroke {
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 2.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .dot {
    fill: var(--vscode-editor-background);
    stroke: var(--ui-accent);
    stroke-width: 2;
  }

  .tip rect {
    fill: var(--ui-text);
  }

  .tip text {
    fill: var(--vscode-editor-background);
    font-size: 11px;
  }

  .error {
    margin: 0;
    padding: var(--ui-space-3) var(--ui-space-4);
    border: 1px solid var(--ui-orange);
    border-radius: var(--ui-radius-lg);
    color: var(--ui-orange);
    font-family: ui-monospace, monospace;
    font-size: var(--ui-text-sm);
  }
</style>
