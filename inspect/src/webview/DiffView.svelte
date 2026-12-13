<script lang="ts">
  import { DiffLineKind, type FileDiff } from '../messages';

  let { diffs, testid = 'change-diff' }: { diffs: FileDiff[]; testid?: string } = $props();

  const MARK = { [DiffLineKind.Context]: ' ', [DiffLineKind.Added]: '+', [DiffLineKind.Removed]: '−' };
</script>

<div class="diffs" data-testid={testid}>
  {#each diffs as file (file.path)}
    <div class="path">{file.path}</div>
    <pre class="diff">{#each file.hunks as hunk, h (h)}{#if h > 0}<span class="gap">⋯</span>{/if}{#each hunk.lines as line, i (i)}<span class="line {line.kind}"><span class="no">{line.now ?? line.old}</span>{MARK[line.kind]} {line.text}</span>{/each}{/each}{#if file.truncated}<span class="gap">… more lines in the file</span>{/if}</pre>
  {/each}
</div>

<style>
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
</style>
