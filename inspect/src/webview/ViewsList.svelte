<script lang="ts">
  import ChartLine from '@lucide/svelte/icons/chart-line';
  import Hash from '@lucide/svelte/icons/hash';
  import Table from '@lucide/svelte/icons/table';
  import type { Component } from 'svelte';
  import { ViewKind, type ViewResult } from '../views-model';
  import './tree-rows.css';

  type Props = { ids: string[]; data: Record<string, ViewResult>; open: string | null; onopen: (id: string) => void };

  let { ids, data, open, onopen }: Props = $props();

  const ICON: Record<ViewKind, Component> = { [ViewKind.Table]: Table, [ViewKind.Number]: Hash, [ViewKind.Chart]: ChartLine };

  const summaryOf = (view: ViewResult | undefined) => {
    if (!view || view.error) {
      return '';
    }
    if (view.kind === ViewKind.Number) {
      return String(Object.values(view.rows[0] ?? {})[0] ?? '');
    }
    return `${view.rows.length}`;
  };
</script>

<div role="list" aria-label="Views" data-testid="views">
  {#each ids as id (id)}
    {@const view = data[id]}
    {@const Icon = ICON[view?.kind ?? ViewKind.Table]}
    <div class="tree-row view" class:picked={open === id} role="listitem" tabindex="0" data-testid="view-row" onclick={() => onopen(id)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onopen(id)}>
      <span class="tree-twist"></span>
      <Icon size={14} class="tree-icon" />
      <span class="tree-name">{view?.title ?? id}</span>
      {#if view?.error}<span class="bad">error</span>{:else}<span class="sum">{summaryOf(view)}</span>{/if}
    </div>
  {:else}
    <p class="empty" data-testid="views-empty">No views yet. Ask your agent to add one: it lands in .feega/views.</p>
  {/each}
</div>

<style>
  .view {
    cursor: pointer;
  }

  .sum {
    margin-left: auto;
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    font-variant-numeric: tabular-nums;
  }

  .bad {
    margin-left: auto;
    color: var(--ui-orange);
    font-size: var(--ui-text-xs);
  }

  .empty {
    margin: 0;
    padding: 8px 12px;
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
  }
</style>
