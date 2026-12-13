<script lang="ts">
  import GitBranch from '@lucide/svelte/icons/git-branch';
  import { SessionState, type SessionView } from '../host/git-session/view';
  import { EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';

  type Props = { view: SessionView | null; destination?: EditView | null; onapply: () => void; ondiscard: () => void; onchanges: () => void; onchoose?: (destination: EditDestination) => void; onend?: (ending: EditEnding) => void };

  let { view, destination = null, onapply, ondiscard, onchanges, onchoose = () => undefined, onend = () => undefined }: Props = $props();

  const finish = (event: Event) => {
    const select = event.currentTarget as HTMLSelectElement;
    select.value && onend(select.value as EditEnding);
    select.value = '';
  };

  const choose = (event: Event) => {
    const select = event.currentTarget as HTMLSelectElement;
    onchoose(select.value as EditDestination);
    select.value = destination?.choice ?? select.value;
  };

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
</script>

{#if view}
  <div class="session" data-testid="session-bar" data-state={view.state}>
    {#if destination}
      <select class="where" data-testid="edit-destination" aria-label="Where my edits go" title="Where your own edits go. Switching moves nothing: edits already made stay where they are until you merge or discard them." value={destination.choice} onchange={choose}>
        {#each destination.options as option (option.destination)}<option value={option.destination} disabled={option.reason !== null} title={option.reason ?? ''}>{option.label}{option.reason ? ` (${option.reason})` : ''}</option>{/each}
      </select>
      <span class="branch" data-testid="edit-where" title="Where edits are going now. Your checked-out branch is never switched."><GitBranch size={12} />{destination.where}</span>
    {:else if view.branch}<span class="branch" data-testid="session-branch" title="Your checked-out branch. Feega never switches it."><GitBranch size={12} />{view.branch}</span>{/if}
    {#if destination?.tree}
      <select class="where" data-testid="edit-finish" aria-label="Finish the edit worktree" title={`${destination.tree.branch}: edits not yet in ${destination.tree.base || 'your branch'}`} onchange={finish}>
        <option value="">Finish…</option>
        <option value={EditEnding.Merge}>Merge into {destination.tree.base || 'your branch'}</option>
        {#if !destination.tree.pr}<option value={EditEnding.PullRequest}>Open pull request</option>{/if}
        <option value={EditEnding.Discard}>Discard worktree</option>
      </select>
      {#if destination.tree.pr}<a class="act link" data-testid="edit-pr-link" href={destination.tree.pr}>Pull request</a>{/if}
    {/if}
    {#if view.state !== SessionState.Off}<span class="count" data-testid="session-count">{plural(view.changes, 'change')} · {plural(view.files, 'file')}</span>{/if}
    <span class="state" data-testid="session-state">{view.label}</span>
    {#if destination?.warning}<span class="warn" data-testid="edit-warning">{destination.warning}</span>{/if}
    {#if view.dirty.length}<span class="warn" data-testid="session-dirty" title={view.dirty.join(', ')}>{plural(view.dirty.length, 'file')} with your own changes</span>{/if}
    <button type="button" class="act" data-testid="session-changes" onclick={onchanges}>Changes</button>
    {#if view.state !== SessionState.Off}
      <button type="button" class="act" data-testid="session-apply" disabled={!view.canApply} title="Commit this session's changes onto your branch" onclick={onapply}>Apply</button>
      <button type="button" class="act" data-testid="session-discard" disabled={!view.canDiscard} title="Restore every file Feega touched to how it was" onclick={ondiscard}>Discard all</button>
    {/if}
  </div>
{/if}

<style>
  .session {
    display: inline-flex;
    flex: 0 1 auto;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
    align-items: center;
    gap: var(--ui-space-2);
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    white-space: nowrap;
  }

  .branch {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--ui-text);
    font-weight: 500;
  }

  .where {
    width: 9.5rem;
    flex: none;
    padding: 1px 4px;
    border: 1px solid var(--ui-divider);
    border-radius: var(--ui-radius-full);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
  }

  .link {
    text-decoration: none;
  }

  .state {
    padding: 1px 8px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-hover);
    font-weight: 500;
  }

  [data-state='active'] .state {
    background: color-mix(in srgb, var(--ui-accent) 20%, transparent);
    color: var(--ui-accent);
  }

  .warn {
    color: var(--ui-orange, var(--ui-accent));
  }

  .act {
    padding: 1px 8px;
    border: 1px solid var(--ui-divider);
    border-radius: var(--ui-radius-full);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    cursor: pointer;
  }

  .act:hover:not(:disabled) {
    background: var(--ui-hover);
  }

  .act:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
