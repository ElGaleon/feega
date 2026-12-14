<script lang="ts">
  import { Popover } from 'bits-ui';
  import Check from '@lucide/svelte/icons/check';
  import GitBranch from '@lucide/svelte/icons/git-branch';
  import { EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';
  import { SessionState, type SessionView } from '../host/git-session/view';
  import { shortName } from './short-name';

  type Props = { view: EditView; session: SessionView | null; onchoose: (destination: EditDestination) => void; onend: (ending: EditEnding) => void; onapply: () => void; ondiscard: () => void; onchanges: () => void };

  let { view, session, onchoose, onend, onapply, ondiscard, onchanges }: Props = $props();

  let open = $state(false);
  let keyboard = $state(false);
  let content = $state<HTMLElement | null>(null);

  const trigger = $derived(view.choice === EditDestination.Worktree && view.tree ? view.tree.branch : view.where);
  const into = $derived(view.tree?.base || 'your branch');
  const pending = $derived(session?.state === SessionState.Active && session.files > 0 ? session.changes : 0);
  const tracked = $derived(session !== null && session.state !== SessionState.Off);
  const counts = $derived(`${plural(pending, 'change')} · ${plural(session?.files ?? 0, 'file')}`);

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

  function act(action: () => void) {
    open = false;
    action();
  }

  function end(ending: EditEnding) {
    open = false;
    onend(ending);
  }

  function focusCurrent(event: Event) {
    event.preventDefault();
    content?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }

  function choose(destination: EditDestination) {
    if (destination === view.choice) {
      return;
    }

    open = false;
    onchoose(destination);
  }
</script>

<Popover.Root bind:open>
  <Popover.Trigger class="edit-trigger" onpointerdown={() => (keyboard = false)} onkeydown={() => (keyboard = true)} title={`Where your edits go: ${view.where}`} aria-label={`Edits go to ${view.where}`} data-testid="edit-destination-trigger">
    <GitBranch size={12} /><span class="edit-name" data-testid="edit-where" title={trigger}>{shortName(trigger)}</span>{#if pending > 0}<span class="edit-badge" data-testid="edit-badge" title={counts}>{pending}</span>{/if}
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content bind:ref={content} data-keyboard={keyboard} onkeydown={() => (keyboard = true)} onOpenAutoFocus={focusCurrent} class="review-popover edit-popover" align="start" sideOffset={10} data-testid="edit-destination-menu">
      {#if session}
        <h4>This session</h4>
        <p class="state" data-testid="session-state-line">{#if tracked}<span data-testid="session-count">{counts}</span>{' · '}{/if}<span data-testid="session-state">{session.label}</span></p>
        {#if session.dirty.length}<p class="notice" data-testid="session-dirty" title={session.dirty.join(', ')}>{plural(session.dirty.length, 'file')} with your own changes</p>{/if}
        <ul class="list">
          {#if tracked}
            <li><button type="button" class="row" data-testid="session-apply" disabled={!session.canApply} title="Commit this session's changes onto your branch" onclick={() => act(onapply)}><span class="mark"></span><span class="grow">Apply</span></button></li>
            <li><button type="button" class="row" data-testid="session-discard" disabled={!session.canDiscard} title="Restore every file Feega touched to how it was" onclick={() => act(ondiscard)}><span class="mark"></span><span class="grow">Discard all</span></button></li>
          {/if}
          <li><button type="button" class="row" data-testid="session-changes" onclick={() => act(onchanges)}><span class="mark"></span><span class="grow">Changes</span></button></li>
        </ul>
      {/if}
      <h4>Where my edits go</h4>
      <ul class="list">
        {#each view.options as option (option.destination)}
          <li>
            <button type="button" class="row" class:current={option.destination === view.choice} disabled={option.reason !== null} role="menuitemradio" aria-checked={option.destination === view.choice} title={option.reason ?? ''} data-testid="edit-option" data-destination={option.destination} onclick={() => choose(option.destination)}>
              <span class="mark">{#if option.destination === view.choice}<Check size={12} />{/if}</span><span class="grow">{option.label}</span>
            </button>
            {#if option.reason}<p class="reason" data-testid="edit-reason">{option.reason}</p>{/if}
          </li>
        {/each}
      </ul>
      {#if view.warning}<p class="notice" data-testid="edit-warning">{view.warning}</p>{/if}
      <p class="hint">Switching moves nothing: edits already made stay where they are until you merge or discard them.</p>
      {#if view.tree}
        <h4 title={view.tree.branch}>Worktree {shortName(view.tree.branch)}</h4>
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
    max-width: 320px;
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

  .edit-badge {
    min-width: 14px;
    padding: 0 4px;
    border-radius: var(--ui-radius-full);
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
    font-size: 10px;
    line-height: 14px;
    text-align: center;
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

  .row:focus {
    outline: none;
  }

  :global([data-keyboard='true']) .row:focus-visible {
    outline: 2px solid var(--ui-accent);
    outline-offset: -2px;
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
