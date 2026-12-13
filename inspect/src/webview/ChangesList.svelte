<script lang="ts">
  import type { ChangeRow, Source } from '../messages';
  import { DiffLineKind, ReviewState, VerdictKind } from '../messages';
  import { diffStat } from '../host/change-diff';
  import { WordKind, wordDiff } from '../host/visual/word-diff';
  import BlastBadge from './BlastBadge.svelte';
  import GitCommit from './GitCommit.svelte';
  import { git } from './git-state.svelte';
  import { visual } from './visual-state.svelte';

  let { changes, asking = null, onselect, onopen, ondiff, onrevert, onrevertall, onscm, onai, onvisual = () => undefined, onreview = () => undefined, onfix = () => undefined }: { changes: ChangeRow[]; asking?: number | null; onselect: (source: Source) => void; onopen: (source: Source) => void; ondiff: (id: number) => void; onrevert: (id: number) => void; onrevertall: () => void; onscm: () => void; onai: () => void; onvisual?: (id: number) => void; onreview?: (id: number) => void; onfix?: (id: number) => void } = $props();

  const AT = /^(.+):(\d+):(\d+)$/;
  const sourceOf = (at: string): Source | null => {
    const m = at.match(AT);
    return m ? { file: m[1], line: Number(m[2]), col: Number(m[3]) } : null;
  };
  const timeOf = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const shortAt = (at: string) => at.split('/').pop() ?? at;

  const ALL = -1;
  const REVERT_TIMEOUT_MS = 30_000;
  let reverting = $state<number | null>(null);
  let confirming = $state<number | null>(null);
  let expanded = $state<number | null>(null);

  const toggle = (id: number) => (expanded = expanded === id ? null : id);

  const HALF = 50;
  const NO_PREVIEW = 'No preview';
  let showing = $state<number | null>(null);
  let cut = $state(HALF);
  let broken = $state<Record<string, boolean>>({});
  let paneWidth = $state(0);
  let dims = $state<Record<string, [number, number]>>({});
  const GAP_PX = 8;
  const stackedAt = (id: number) => paneWidth > 0 && frameOf(id).w * 2 + GAP_PX > paneWidth;
  const pairRoom = (id: number) => (stackedAt(id) ? paneWidth : (paneWidth - GAP_PX) / 2);
  const asked = new Map<number, boolean>();

  function toggleVisual(change: ChangeRow) {
    showing = showing === change.id ? null : change.id;
    if (showing === null) {
      return;
    }
    asked.set(change.id, change.shots === true);
    onvisual(change.id);
  }

  $effect(() => {
    const change = changes.find((one) => one.id === showing);
    if (change?.shots && asked.get(change.id) === false) {
      asked.set(change.id, true);
      onvisual(change.id);
    }
  });

  const frameOf = (id: number) => {
    const sides = [dims[`${id}-before`], dims[`${id}-after`]].filter((d) => d !== undefined);
    return { w: Math.max(0, ...sides.map((d) => d[0])), h: Math.max(0, ...sides.map((d) => d[1])) };
  };
  const scaleOf = (id: number, room: number) => {
    const { w } = frameOf(id);
    return w > 0 && room > 0 ? Math.min(1, room / w) : 1;
  };
  const sizeStyle = (id: number, side: string, room: number) => {
    const d = dims[`${id}-${side}`];
    const k = scaleOf(id, room);
    return d ? `width:${Math.round(d[0] * k)}px;height:${Math.round(d[1] * k)}px` : '';
  };
  const frameStyle = (id: number) => {
    const { w, h } = frameOf(id);
    const k = scaleOf(id, paneWidth);
    return w > 0 ? `width:${Math.round(w * k)}px;height:${Math.round(h * k)}px;` : '';
  };
  const measured = (id: number, side: string, image: HTMLImageElement) => (dims[`${id}-${side}`] = [image.naturalWidth, image.naturalHeight]);
  const srcOf = (png: string) => `data:image/png;base64,${png}`;
  const WORD_TAG = { [WordKind.Same]: 'span', [WordKind.Removed]: 'del', [WordKind.Added]: 'ins' } as const;
  const MARK = { [DiffLineKind.Context]: ' ', [DiffLineKind.Added]: '+', [DiffLineKind.Removed]: '−' };
  let seen: ChangeRow[] | null = null;

  $effect(() => {
    if (changes !== seen) {
      seen = changes;
      reverting = null;
    }
  });

  $effect(() => {
    if (asking !== null) {
      reverting = null;
    }
  });

  $effect(() => {
    if (reverting === null) {
      return;
    }
    const timer = setTimeout(() => (reverting = null), REVERT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  });

  const fileCount = $derived(new Set(changes.flatMap((change) => change.files)).size || changes.length);

  const focusOnMount = (node: HTMLElement) => node.focus();

  function revert(id: number) {
    confirming = null;
    reverting = id;
    if (id === ALL) {
      onrevertall();
      return;
    }
    onrevert(id);
  }
</script>

{#snippet spinner()}<span class="spinner" aria-hidden="true"></span>{/snippet}

<div class="changes" data-testid="changes">
  <div class="list" data-testid="changes-list">
    {#if !changes.length}<p class="empty">No edits yet in this workspace.</p>{:else}<h4 class="list-title" data-testid="changes-title">{git.view?.feega.length ? 'Included in this commit' : 'Edits'}</h4>{/if}
    {#each changes as change (change.id)}
      {@const source = sourceOf(change.at)}
      <div class="row">
        <button type="button" class="what" onclick={() => source && onselect(source)}>
          <strong>{change.prop}</strong>
          <span class="value">{change.value}</span>
          {#if change.summary}<span class="summary" data-testid="change-summary">{change.summary}</span>{/if}
          <span class="meta">{shortAt(change.at)}{change.scope ? ` · ${change.scope}` : ''} · {timeOf(change.time)}{change.by ? ` · by ${change.by}` : ''}</span>
        </button>
        {#if change.diffs?.length || change.blast || change.shots}
          <div class="review">
            {#each change.diffs ?? [] as file (file.path)}
              <button type="button" class="stat" data-testid="change-stat" aria-expanded={expanded === change.id} title={file.path} onclick={() => toggle(change.id)}>{diffStat(file)}</button>
            {/each}
            {#if change.diffs?.length || change.shots}<button type="button" class="stat visual-toggle" data-testid="change-visual" aria-expanded={showing === change.id} onclick={() => toggleVisual(change)}>Visual</button>{/if}
            {#if change.blast}<BlastBadge blast={change.blast} {onopen} />{/if}
          </div>
        {/if}
        {#if expanded === change.id}
          <div class="diffs" data-testid="change-diff">
            {#each change.diffs ?? [] as file (file.path)}
              <div class="path">{file.path}</div>
              <pre class="diff">{#each file.hunks as hunk, h (h)}{#if h > 0}<span class="gap">⋯</span>{/if}{#each hunk.lines as line, i (i)}<span class="line {line.kind}"><span class="no">{line.now ?? line.old}</span>{MARK[line.kind]} {line.text}</span>{/each}{/each}{#if file.truncated}<span class="gap">… more lines in the file</span>{/if}</pre>
            {/each}
          </div>
        {/if}
        {#if showing === change.id}
          {@const pair = visual.shots[change.id]}
          <div class="visual" data-testid="change-visual-panel" bind:clientWidth={paneWidth}>
            {#if change.text}
              <p class="words" data-testid="word-diff">{#each wordDiff(change.text.was, change.text.now) as part, i (i)}{#if i > 0}{' '}{/if}<svelte:element this={WORD_TAG[part.kind]} class="word {part.kind}">{part.text}</svelte:element>{/each}</p>
            {/if}
            {#if pair === undefined}
              <p class="nopreview">Loading…</p>
            {:else if pair === null}
              <p class="nopreview" data-testid="no-preview">{NO_PREVIEW}</p>
            {:else}
              {@const both = pair.before && pair.after && !broken[`${change.id}-before`] && !broken[`${change.id}-after`]}
              <div class="pair" class:stacked={stackedAt(change.id)}>
                {#each [['before', pair.before], ['after', pair.after]] as [side, png] (side)}
                  <figure class="shot" data-testid="visual-{side}">
                    <figcaption>{side === 'before' ? 'Before' : 'After'}</figcaption>
                    {#if png && !broken[`${change.id}-${side}`]}
                      <img src={srcOf(png)} alt="{side} the edit" style={sizeStyle(change.id, side, pairRoom(change.id))} onload={(e) => measured(change.id, side, e.currentTarget)} onerror={() => (broken[`${change.id}-${side}`] = true)} />
                    {:else}
                      <span class="nopreview">{NO_PREVIEW}</span>
                    {/if}
                  </figure>
                {/each}
              </div>
              {#if both}
                <div class="compare" data-testid="visual-frame" style="{frameStyle(change.id)}--cut: {cut}%">
                  <div class="layer"><img src={srcOf(pair.after!)} alt="after the edit" style={sizeStyle(change.id, 'after', paneWidth)} onload={(e) => measured(change.id, 'after', e.currentTarget)} /></div>
                  <div class="layer over" data-testid="visual-overlay" style="--cut: {cut}%"><img src={srcOf(pair.before!)} alt="before the edit" style={sizeStyle(change.id, 'before', paneWidth)} onload={(e) => measured(change.id, 'before', e.currentTarget)} /></div>
                  <span class="edge" aria-hidden="true"></span>
                  <input type="range" min="0" max="100" aria-label="Compare before and after" data-testid="visual-slider" bind:value={cut} />
                </div>
              {/if}
            {/if}
          </div>
        {/if}
        <div class="actions">
          {#if source}<button type="button" class="link" onclick={() => onopen(source)}>Open</button>{/if}
          <button type="button" class="link" onclick={() => ondiff(change.id)}>Open diff</button>
          {#if confirming === change.id}
            <span class="ask">Revert this edit?</span>
            <button type="button" class="link danger" data-testid="revert-one-yes" onclick={() => revert(change.id)}>Revert</button>
            <button type="button" class="link" data-testid="revert-one-cancel" use:focusOnMount onclick={() => (confirming = null)}>Cancel</button>
          {:else}
            <button type="button" class="link" data-testid="change-review" disabled={change.review?.state === ReviewState.Running} onclick={() => onreview(change.id)}>{change.review ? 'Review again' : 'Ask agent to review'}</button>
            <button type="button" class="link" data-testid="revert-one" disabled={reverting !== null} aria-busy={reverting === change.id} onclick={() => (confirming = change.id)}>{#if reverting === change.id}{@render spinner()}Reverting…{:else}Revert{/if}</button>
          {/if}
        </div>
        {#if change.review}
          {@const review = change.review}
          <p class="verdict" data-testid="review-verdict">
            {#if review.state === ReviewState.Running}
              {@render spinner()}Reviewing…
            {:else if review.state === ReviewState.Failed}
              ⚠ {review.reason}
            {:else if review.verdict.kind === VerdictKind.Good}
              ✓ Looks good
            {:else if review.verdict.kind === VerdictKind.Issue}
              ⚠ {review.verdict.reason}
              {#if review.verdict.suggestion}<button type="button" class="link" data-testid="review-apply" onclick={() => onfix(change.id)}>Apply suggestion</button>{/if}
            {:else}
              ? Could not read the review
            {/if}
          </p>
        {/if}
      </div>
    {/each}
  </div>
  <div class="dock" data-testid="changes-dock">
    <GitCommit {changes} {onai} {onscm} />
    <div class="footer">
      {#if confirming === ALL}
        <div class="confirm" role="alertdialog" aria-label="Discard all changes" data-testid="discard-confirm">
          <p>Discard changes in {fileCount} {fileCount === 1 ? 'file' : 'files'}? This can't be undone.</p>
          <div class="confirm-actions">
            <button type="button" class="discard" data-testid="discard-yes" onclick={() => revert(ALL)}>Discard</button>
            <button type="button" class="cancel" data-testid="discard-cancel" use:focusOnMount onclick={() => (confirming = null)}>Cancel</button>
          </div>
        </div>
      {:else}
        <button type="button" class="discard" data-testid="discard-all" disabled={!changes.length || reverting !== null} aria-busy={reverting === ALL} onclick={() => (confirming = ALL)}>{#if reverting === ALL}{@render spinner()}Discarding…{:else}Discard all changes{/if}</button>
      {/if}
    </div>
  </div>
</div>

<style>
  .changes {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    font-size: var(--ui-text-sm);
  }

  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .dock {
    flex: none;
    background: var(--ui-panel);
  }

  .footer {
    display: flex;
    justify-content: center;
    padding: 4px 12px 8px;
    border-top: 1px solid var(--ui-divider);
  }

  .discard {
    padding: 2px 4px;
    border: 0;
    background: none;
    color: var(--ui-danger, #e5484d);
    font: inherit;
    font-size: var(--ui-text-xs);
    opacity: 0.8;
    cursor: pointer;
  }

  .confirm {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
  }

  .confirm p {
    margin: 0;
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
  }

  .confirm-actions {
    display: flex;
    gap: 8px;
  }

  .cancel {
    padding: 2px 4px;
    border: 0;
    background: none;
    color: var(--ui-text);
    font: inherit;
    font-size: var(--ui-text-xs);
    cursor: pointer;
  }

  .ask {
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
  }

  .link.danger {
    color: var(--ui-danger, #e5484d);
  }

  .discard:hover:not(:disabled) {
    opacity: 1;
  }

  .discard:disabled {
    color: var(--ui-text-3);
    cursor: default;
  }

  .row {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--ui-divider);
  }

  .what {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .value {
    overflow: hidden;
    max-width: 140px;
    color: var(--ui-text-2);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta {
    width: 100%;
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .summary {
    width: 100%;
    color: var(--ui-text-2);
  }

  .review {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    font-size: var(--ui-text-xs);
  }

  .stat {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-text-2);
    font: inherit;
    font-family: var(--ui-mono, monospace);
    cursor: pointer;
  }

  .path {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .diff {
    margin: 2px 0 0;
    overflow-x: auto;
    border-radius: var(--ui-radius-md);
    background: var(--ui-input);
    font-family: var(--ui-mono, monospace);
    font-size: var(--ui-text-xs);
    line-height: 1.5;
  }

  .line {
    display: block;
    padding: 0 6px;
    white-space: pre;
  }

  .line.added {
    background: color-mix(in srgb, var(--ui-success, #2a9d4a) 18%, transparent);
    color: var(--ui-success, #2a9d4a);
  }

  .line.removed {
    background: color-mix(in srgb, var(--ui-danger, #d33) 18%, transparent);
    color: var(--ui-danger, #d33);
  }

  .line.context {
    color: var(--ui-text-2);
  }

  .no {
    display: inline-block;
    min-width: 3ch;
    margin-right: 6px;
    color: var(--ui-text-3);
    text-align: right;
  }

  .gap {
    display: block;
    padding: 0 6px;
    color: var(--ui-text-3);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }

  .visual {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 2px;
  }

  .words {
    margin: 0;
    line-height: 1.5;
  }

  .word.removed {
    background: color-mix(in srgb, var(--ui-danger, #d33) 18%, transparent);
    color: var(--ui-danger, #d33);
    text-decoration: line-through;
  }

  .word.added {
    background: color-mix(in srgb, var(--ui-success, #2a9d4a) 18%, transparent);
    color: var(--ui-success, #2a9d4a);
    text-decoration: none;
  }

  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .pair.stacked {
    grid-template-columns: 1fr;
  }

  .shot {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    min-width: 0;
  }

  .shot figcaption {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .shot img {
    display: block;
    max-width: none;
    align-self: flex-start;
    border: 1px solid var(--ui-divider);
    border-radius: var(--ui-radius-md);
    background: #fff;
  }

  .nopreview {
    margin: 0;
    padding: 8px;
    border: 1px dashed var(--ui-divider);
    border-radius: var(--ui-radius-md);
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .compare {
    position: relative;
    max-width: 100%;
    border: 1px solid var(--ui-divider);
    border-radius: var(--ui-radius-md);
    background: #fff;
    overflow: hidden;
  }

  .layer {
    position: absolute;
    inset: 0;
  }

  .layer img {
    display: block;
    max-width: none;
  }

  .layer.over {
    clip-path: inset(0 calc(100% - var(--cut)) 0 0);
  }

  .edge {
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--cut);
    width: 2px;
    background: var(--ui-accent);
    pointer-events: none;
  }

  .compare input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
  }

  .verdict {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    margin: 0;
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
  }

  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-accent);
    font: inherit;
    font-size: var(--ui-text-xs);
    cursor: pointer;
  }

  .spinner {
    display: inline-block;
    width: 10px;
    height: 10px;
    border: 1.5px solid currentColor;
    border-right-color: transparent;
    border-radius: var(--ui-radius-full);
    vertical-align: -1px;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .link[aria-busy='true']:disabled {
    opacity: 1;
  }

  .link:disabled {
    color: var(--ui-text-3);
    cursor: default;
  }

  .list-title {
    margin: 0;
    padding: 8px 12px 2px;
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
    font-weight: 500;
  }

  .empty {
    padding: 12px;
    color: var(--ui-text-2);
  }
</style>
