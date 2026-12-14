<script lang="ts">
  import { tick } from 'svelte';
  import { Popover } from 'bits-ui';
  import GitBranch from '@lucide/svelte/icons/git-branch';
  import GitMerge from '@lucide/svelte/icons/git-merge';
  import GitPullRequest from '@lucide/svelte/icons/git-pull-request';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { BUSY_LABEL, BUSY_OF_ENDING, CONFIRMS, CONFIRM_OF_ENDING, EditBusy, EditConfirm, EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';
  import { SessionState, type SessionView } from '../host/git-session/view';
  import { shortName } from './short-name';

  type Props = { view: EditView; session: SessionView | null; ask?: { id: number; confirm: EditConfirm } | null; onanswer?: (id: number, yes: boolean) => void; onchoose: (destination: EditDestination) => void; onend: (ending: EditEnding) => void; onapply: () => void; ondiscard: () => void; onchanges: () => void };

  let { view, session, ask: asked = null, onanswer, onchoose, onend, onapply, ondiscard, onchanges }: Props = $props();

  const BUSY_OF_DESTINATION: Record<EditDestination, EditBusy> = { [EditDestination.CurrentBranch]: EditBusy.ToBranch, [EditDestination.Worktree]: EditBusy.ToWorktree };
  const DESTINATION_OF_BUSY: Partial<Record<EditBusy, EditDestination>> = { [EditBusy.ToBranch]: EditDestination.CurrentBranch, [EditBusy.ToWorktree]: EditDestination.Worktree };
  const ENDING_OF_BUSY: Partial<Record<EditBusy, EditEnding>> = { [EditBusy.Merge]: EditEnding.Merge, [EditBusy.PullRequest]: EditEnding.PullRequest, [EditBusy.DiscardTree]: EditEnding.Discard };

  let open = $state(false);
  let keyboard = $state(false);
  let content = $state<HTMLElement | null>(null);
  let cancel = $state<HTMLElement | null>(null);
  let confirming = $state<EditConfirm | null>(null);
  let sent = $state<EditBusy | null>(null);

  const trigger = $derived(view.choice === EditDestination.Worktree && view.tree ? view.tree.branch : view.where);
  const into = $derived(view.tree?.base || 'your branch');
  const pending = $derived(session?.state === SessionState.Active && session.files > 0 ? session.changes : 0);
  const tracked = $derived(session !== null && session.state !== SessionState.Off);
  const counts = $derived(`${plural(pending, 'change')} · ${plural(session?.files ?? 0, 'file')}`);
  const busy = $derived(view.busy?.kind ?? sent);
  const busyLabel = $derived(busy ? (view.busy?.label ?? BUSY_LABEL[busy]) : null);
  const facts = $derived({ changes: pending, into, branch: view.tree?.branch ?? '' });
  const ACTIONS: Record<EditConfirm, () => void> = {
    [EditConfirm.DiscardAll]: () => (open = false, ondiscard()),
    [EditConfirm.Merge]: () => endWith(EditEnding.Merge),
    [EditConfirm.DiscardTree]: () => endWith(EditEnding.Discard),
    [EditConfirm.PullRequest]: () => endWith(EditEnding.PullRequest)
  };

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

  $effect(() => {
    void view;
    sent = null;
  });

  $effect(() => {
    if (!asked) {
      return;
    }

    open = true;
    confirming = asked.confirm;
    tick().then(() => cancel?.focus());
  });

  $effect(() => {
    if (!open) {
      confirming = null;
    }
  });

  $effect(() => {
    if (asked && confirming !== asked.confirm) {
      reply(asked.id, false);
    }
  });

  let answered = 0;

  function reply(id: number, yes: boolean) {
    if (id === answered) {
      return;
    }

    answered = id;
    onanswer?.(id, yes);
  }

  async function ask(kind: EditConfirm) {
    if (busy) {
      return;
    }

    confirming = kind;
    await tick();
    cancel?.focus();
  }

  function confirmed() {
    const kind = confirming;
    confirming = null;
    if (asked) {
      reply(asked.id, true);
      return;
    }

    kind && !busy && ACTIONS[kind]();
  }

  function endWith(ending: EditEnding) {
    sent = BUSY_OF_ENDING[ending];
    onend(ending);
  }

  function act(action: () => void) {
    open = false;
    action();
  }

  function focusCurrent(event: Event) {
    event.preventDefault();
    content?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }

  function escape(event: KeyboardEvent) {
    if (confirming) {
      event.preventDefault();
      confirming = null;
    }
  }

  function choose(destination: EditDestination) {
    if (destination === view.choice || busy) {
      return;
    }

    sent = BUSY_OF_DESTINATION[destination];
    onchoose(destination);
  }
</script>

{#snippet confirm(kind: EditConfirm)}
  <div class="confirm" role="alertdialog" aria-label={CONFIRMS[kind].ask(facts)} data-testid="edit-confirm" data-confirm={kind}>
    {#if asked}<p class="by" data-testid="edit-confirm-by">Agent wants to {CONFIRMS[kind].agent}.</p>{/if}
    <p>{CONFIRMS[kind].ask(facts)}</p>
    <div class="buttons">
      <button type="button" class="btn" bind:this={cancel} data-testid="edit-confirm-cancel" onclick={() => (confirming = null)}>Cancel</button>
      <button type="button" class="btn" class:danger={CONFIRMS[kind].danger} class:primary={!CONFIRMS[kind].danger} data-testid="edit-confirm-yes" onclick={confirmed}>{CONFIRMS[kind].yes}</button>
    </div>
  </div>
{/snippet}

<Popover.Root bind:open>
  <Popover.Trigger class="edit-trigger" onpointerdown={() => (keyboard = false)} onkeydown={() => (keyboard = true)} title={busyLabel ?? `Where your edits go: ${view.where}`} aria-label={`Edits go to ${view.where}`} aria-busy={busy !== null} data-testid="edit-destination-trigger">
    {#if busy}<span class="spin" data-testid="edit-trigger-spinner"><LoaderCircle size={12} /></span>{:else}<GitBranch size={12} />{/if}<span class="edit-name" data-testid="edit-where" title={trigger}>{shortName(trigger)}</span>{#if pending > 0}<span class="edit-badge" data-testid="edit-badge" title={counts}>{pending}</span>{/if}
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content bind:ref={content} data-keyboard={keyboard} onkeydown={() => (keyboard = true)} onOpenAutoFocus={focusCurrent} onEscapeKeydown={escape} class="review-popover edit-popover" align="start" sideOffset={10} data-testid="edit-destination-menu">
      {#if session}
        <section class="sec" data-testid="session-section">
          <h4>This session</h4>
          <p class="state" data-testid="session-state-line">{#if tracked}<span data-testid="session-count">{counts}</span>{' · '}{/if}<span data-testid="session-state">{session.label}</span></p>
          {#if session.dirty.length}<p class="notice" data-testid="session-dirty" title={session.dirty.join(', ')}>{plural(session.dirty.length, 'file')} with your own changes</p>{/if}
          {#if confirming === EditConfirm.DiscardAll}
            {@render confirm(EditConfirm.DiscardAll)}
          {:else}
            <div class="buttons">
              {#if tracked}
                <button type="button" class="btn primary" data-testid="session-apply" disabled={!session.canApply || busy !== null} title="Commit this session's changes onto your branch" onclick={() => act(onapply)}>Apply</button>
                <button type="button" class="btn ghost-danger" data-testid="session-discard" disabled={!session.canDiscard || busy !== null} title="Restore every file Feega touched to how it was" onclick={() => ask(EditConfirm.DiscardAll)}>Discard all</button>
              {/if}
              <button type="button" class="link" data-testid="session-changes" onclick={() => act(onchanges)}>Changes</button>
            </div>
          {/if}
        </section>
      {/if}
      <section class="sec" role="radiogroup" aria-label="Where my edits go" data-testid="destination-section">
        <h4>Where my edits go</h4>
        <ul class="list">
          {#each view.options as option (option.destination)}
            <li>
              <button type="button" class="choice" class:current={option.destination === view.choice} disabled={option.reason !== null || busy !== null} role="radio" aria-checked={option.destination === view.choice} title={option.reason ?? ''} data-testid="edit-option" data-destination={option.destination} data-pending={busy !== null && DESTINATION_OF_BUSY[busy] === option.destination} onclick={() => choose(option.destination)}>
                <span class="radio" class:on={option.destination === view.choice}>{#if busy !== null && DESTINATION_OF_BUSY[busy] === option.destination}<span class="spin" data-testid="edit-option-spinner"><LoaderCircle size={12} /></span>{/if}</span>
                <span class="text"><span class="name">{option.label}</span><span class="desc">{busy !== null && DESTINATION_OF_BUSY[busy] === option.destination ? busyLabel : option.description}</span></span>
              </button>
              {#if option.reason}<p class="reason" data-testid="edit-reason">{option.reason}</p>{/if}
            </li>
          {/each}
        </ul>
        {#if view.warning}<p class="notice" data-testid="edit-warning">{view.warning}</p>{/if}
        <p class="hint">Switching moves nothing: edits already made stay where they are until you merge or discard them.</p>
        {#if view.error}<p class="problem" role="alert" data-testid="edit-error">{view.error}</p>{/if}
      </section>
      {#if view.tree}
        <section class="sec" data-testid="worktree-section">
          <h4 title={view.tree.branch}>Worktree {shortName(view.tree.branch)}</h4>
          {#if confirming === EditConfirm.Merge || confirming === EditConfirm.DiscardTree || confirming === EditConfirm.PullRequest}
            {@render confirm(confirming)}
          {:else}
            <div class="buttons stack">
              {#if view.tree.pr}
                <a class="btn" href={view.tree.pr} data-testid="edit-pr-link"><GitPullRequest size={13} />Pull request opened</a>
              {:else}
                <button type="button" class="btn primary" data-testid="edit-end-pr" disabled={busy !== null} onclick={() => ask(CONFIRM_OF_ENDING[EditEnding.PullRequest])}>{#if busy === EditBusy.PullRequest}<span class="spin"><LoaderCircle size={13} /></span>{busyLabel}{:else}<GitPullRequest size={13} />Open pull request{/if}</button>
              {/if}
              <button type="button" class="btn" data-testid="edit-end-merge" disabled={busy !== null} onclick={() => ask(CONFIRM_OF_ENDING[EditEnding.Merge])}>{#if busy === EditBusy.Merge}<span class="spin"><LoaderCircle size={13} /></span>{busyLabel}{:else}<GitMerge size={13} />Merge into {into}{/if}</button>
              <button type="button" class="btn ghost-danger" data-testid="edit-end-discard" disabled={busy !== null} onclick={() => ask(CONFIRM_OF_ENDING[EditEnding.Discard])}>{#if busy === EditBusy.DiscardTree}<span class="spin"><LoaderCircle size={13} /></span>{busyLabel}{:else}<Trash2 size={13} />Discard worktree{/if}</button>
            </div>
          {/if}
        </section>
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
    width: 320px;
    gap: 0;
    outline: none;
  }

  :global(.edit-popover:focus),
  :global(.edit-popover:focus-visible) {
    outline: none;
  }

  .sec {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 0;
    border-top: 1px solid var(--ui-divider);
  }

  .sec:first-child {
    padding-top: 0;
    border-top: 0;
  }

  .sec:last-child {
    padding-bottom: 0;
  }

  h4 {
    margin: 0;
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  p {
    margin: 0;
  }

  .state {
    color: var(--ui-text-2);
  }

  .hint,
  .reason {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .reason {
    padding: 2px 6px 0 28px;
  }

  .notice,
  .problem {
    padding: 6px 8px;
    border-radius: var(--ui-radius-sm);
    background: color-mix(in srgb, var(--ui-orange) 14%, transparent);
    color: var(--ui-text);
  }

  .problem {
    background: color-mix(in srgb, var(--ui-danger, #e5484d) 14%, transparent);
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .buttons.stack {
    flex-direction: column;
    align-items: stretch;
  }

  .btn,
  .link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-sizing: border-box;
    height: 26px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-input);
    color: var(--ui-text);
    font: inherit;
    font-size: var(--ui-text-xs);
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
  }

  .btn.primary {
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  .btn.danger {
    background: var(--ui-danger, #e5484d);
    color: #fff;
  }

  .btn.ghost-danger {
    background: transparent;
    color: var(--ui-danger, #e5484d);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-danger, #e5484d) 45%, transparent);
  }

  .link {
    margin-left: auto;
    padding: 0 4px;
    background: transparent;
    color: var(--ui-text-2);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .btn:hover:not(:disabled),
  .link:hover {
    filter: brightness(1.12);
  }

  .btn:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .btn:focus,
  .link:focus,
  .choice:focus {
    outline: none;
  }

  .btn:focus-visible,
  .link:focus-visible,
  .choice:focus-visible {
    outline: 2px solid var(--ui-accent);
    outline-offset: 1px;
  }

  .choice {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    box-sizing: border-box;
    width: 100%;
    padding: 7px 8px;
    border: 1px solid transparent;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .choice:hover:not(:disabled) {
    background: var(--ui-input);
  }

  .choice.current {
    border-color: var(--ui-accent);
    background: color-mix(in srgb, var(--ui-accent) 8%, transparent);
  }

  .choice:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .choice.current:disabled {
    opacity: 1;
  }

  .radio {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 14px;
    height: 14px;
    margin-top: 2px;
    border: 1.5px solid var(--ui-text-3);
    border-radius: 50%;
  }

  .radio.on {
    border-color: var(--ui-accent);
    background: radial-gradient(circle, var(--ui-accent) 0 4px, transparent 5px);
  }

  .text {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 2px;
  }

  .name {
    font-weight: 600;
  }

  .desc {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .confirm {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
    border-radius: var(--ui-radius-sm);
    background: color-mix(in srgb, var(--ui-danger, #e5484d) 10%, transparent);
  }

  .by {
    color: var(--ui-text-2);
    font-size: var(--ui-text-xs);
    font-weight: 600;
  }

  .confirm .buttons {
    justify-content: flex-end;
  }

  .spin {
    display: inline-flex;
    animation: edit-spin 0.8s linear infinite;
  }

  @keyframes edit-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
