<script lang="ts">
  import { Popover } from 'bits-ui';
  import Check from '@lucide/svelte/icons/check';
  import GitBranch from '@lucide/svelte/icons/git-branch';
  import { EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';

  type Props = { view: EditView; pending: number; onchoose: (destination: EditDestination) => void; onend: (ending: EditEnding) => void };

  let { view, pending, onchoose, onend }: Props = $props();

  let open = $state(false);

  const trigger = $derived(view.choice === EditDestination.Worktree && view.tree ? view.tree.branch : view.where);
  const into = $derived(view.tree?.base || 'your branch');
  const changes = $derived(`${pending} pending change${pending === 1 ? '' : 's'}`);

  function end(ending: EditEnding) {
    open = false;
    onend(ending);
  }

  function choose(destination: EditDestination) {
    open = false;
    onchoose(destination);
  }
</script>

<Popover.Root bind:open>
  <Popover.Trigger class="edit-trigger" title={`Where your edits go: ${view.where}`} aria-label={`Edits go to ${view.where}`} data-testid="edit-destination-trigger">
    <GitBranch size={12} /><span class="edit-name" data-testid="edit-where">{trigger}</span>
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content class="review-popover edit-popover" align="start" sideOffset={10} data-testid="edit-destination-menu">
      <h4>Where my edits go</h4>
      <ul class="list">
        {#each view.options as option (option.destination)}
          <li>
            <button type="button" class="row" class:current={option.destination === view.choice} disabled={option.reason !== null || option.destination === view.choice} title={option.reason ?? ''} data-testid="edit-option" data-destination={option.destination} onclick={() => choose(option.destination)}>
              <span class="mark">{#if option.destination === view.choice}<Check size={12} />{/if}</span><span class="grow">{option.label}</span>
            </button>
            {#if option.reason}<p class="reason" data-testid="edit-reason">{option.reason}</p>{/if}
          </li>
        {/each}
      </ul>
      <p class="state" data-testid="edit-pending">{changes} in {view.where}</p>
      {#if view.warning}<p class="notice" data-testid="edit-warning">{view.warning}</p>{/if}
      <p class="hint">Switching moves nothing: edits already made stay where they are until you merge or discard them.</p>
      {#if view.tree}
        <h4>Worktree {view.tree.branch}</h4>
        <ul class="list">
          <li>
            {#if view.tree.pr}
              <a class="row" href={view.tree.pr} data-testid="edit-pr-link"><span class="mark"></span><span class="grow">Pull request opened</span></a>
            {:else}
              <button type="button" class="row" data-testid="edit-end-pr" onclick={() => end(EditEnding.PullRequest)}><span class="mark"></span><span class="grow">Open pull request</span></button>
            {/if}
          </li>
          <li><button type="button" class="row" data-testid="edit-end-merge" onclick={() => end(EditEnding.Merge)}><span class="mark"></span><span class="grow">Merge into {into}</span></button></li>
          <li><button type="button" class="row" data-testid="edit-end-discard" onclick={() => end(EditEnding.Discard)}><span class="mark"></span><span class="grow">Discard worktree</span></button></li>
        </ul>
      {/if}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>

<style>
  :global(.edit-trigger) {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    min-width: 0;
    max-width: 170px;
    flex: 0 1 auto;
    padding: 0 8px;
    border: 0;
    border-radius: var(--ui-radius-full);
    background: transparent;
    color: var(--ui-text-2);
    font: inherit;
    font-size: var(--ui-text-xs);
    font-weight: 600;
    cursor: pointer;
  }

  :global(.edit-trigger:hover),
  :global(.edit-trigger[data-state='open']) {
    background: var(--ui-hover, rgba(127, 127, 127, 0.18));
    color: var(--ui-text);
  }

  .edit-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :global(.edit-popover) {
    width: 300px;
    gap: 4px;
  }

  h4 {
    margin: 8px 0 2px;
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  h4:first-child {
    margin-top: 0;
  }

  p {
    margin: 0;
  }

  .state {
    color: var(--ui-text-3);
  }

  .hint,
  .reason {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .reason {
    padding: 0 6px 4px 28px;
  }

  .notice {
    padding: 6px 8px;
    border-radius: var(--ui-radius-sm);
    background: color-mix(in srgb, var(--ui-orange) 14%, transparent);
    color: var(--ui-text);
  }

  .list {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    width: 100%;
    padding: 5px 6px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  .row:hover:not(:disabled) {
    background: var(--ui-input);
  }

  .row:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .row.current {
    opacity: 1;
  }

  .mark {
    display: inline-flex;
    width: 14px;
    flex: none;
    justify-content: center;
    color: var(--ui-text-3);
  }

  .grow {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
