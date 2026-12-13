<script lang="ts">
  import GitPullRequest from '@lucide/svelte/icons/git-pull-request';
  import { BranchOutcome, PullDraft, PullPush, PullStatus, ToHost, type PullView } from '../messages';
  import { branch } from './branch-state.svelte';
  import { pullLabel, routeLabel } from './branch-view';
  import { toHost } from './host';

  let { pull, oncommit }: { pull: PullView; oncommit: () => void } = $props();

  let editing = $state(false);
  let base = $state('');
  let title = $state('');
  let body = $state('');
  let draft = $state(false);

  const created = $derived(branch.result?.outcome === BranchOutcome.Done && branch.result.url ? branch.result : null);
  const askable = $derived(pull.status === PullStatus.Ready);
  const label = $derived(pull.pushed ? 'Create pull request' : 'Push and create');

  function begin() {
    base = pull.base;
    title = pull.title;
    body = pull.body;
    draft = false;
    branch.result = null;
    editing = true;
  }

  function submit() {
    branch.result = null;
    toHost({ kind: ToHost.GitPullCreate, base, title, body, draft: draft ? PullDraft.Yes : PullDraft.No, push: pull.pushed ? PullPush.Skip : PullPush.Push });
  }

  const open = (url: string) => toHost({ kind: ToHost.GitPullOpen, url });
</script>

<h4>Pull request</h4>
{#if created?.url}
  <div class="done" data-testid="pr-created">
    <p>{created.text}</p>
    <div class="actions">
      <button type="button" class="primary" data-testid="pr-open" onclick={() => open(created.url!)}>Open</button>
    </div>
  </div>
{:else if pull.status === PullStatus.Existing && pull.existing}
  {@const existing = pull.existing}
  <button type="button" class="row" title={pullLabel(existing)} data-testid="pr-existing" onclick={() => open(existing.url)}>
    <span class="mark"><GitPullRequest size={12} /></span><span class="grow"><span class="subject">Open PR #{existing.number}</span><span class="meta">{pullLabel(existing)}</span></span>
  </button>
{:else if !askable}
  <button type="button" class="row" disabled data-testid="pr-row"><span class="mark"><GitPullRequest size={12} /></span><span class="grow">Create pull request</span></button>
  <p class="hint" data-testid="pr-reason">{pull.reason}</p>
{:else if !editing}
  <button type="button" class="row" data-testid="pr-row" onclick={begin}>
    <span class="mark"><GitPullRequest size={12} /></span><span class="grow">Create pull request</span><span class="meta">{pull.branch} → {pull.base}</span>
  </button>
{:else}
  <form class="form" data-testid="pr-form" onsubmit={(event) => (event.preventDefault(), title.trim() && submit())}>
    <label>Base<input type="text" list="pr-bases" data-testid="pr-base" bind:value={base} /></label>
    <datalist id="pr-bases">{#each pull.bases as name (name)}<option value={name} data-testid="pr-base-option"></option>{/each}</datalist>
    <label>Title<input type="text" data-testid="pr-title" bind:value={title} /></label>
    <label>Description<textarea rows="4" data-testid="pr-body" bind:value={body}></textarea></label>
    <label class="inline"><input type="checkbox" data-testid="pr-draft" bind:checked={draft} />Draft</label>
    {#if pull.warning}
      <div class="warning" data-testid="pr-warning">
        <p>{pull.warning}</p>
        <button type="button" data-testid="pr-commit-first" onclick={oncommit}>Commit first</button>
      </div>
    {/if}
    <p class="hint" data-testid="pr-route">Created {routeLabel(pull.route)}.</p>
    <div class="actions">
      <button type="submit" class="primary" disabled={!title.trim()} data-testid="pr-submit">{label}</button>
      <button type="button" data-testid="pr-cancel" onclick={() => (editing = false)}>Cancel</button>
    </div>
  </form>
{/if}

<style>
  p {
    margin: 0;
  }

  h4 {
    margin: 8px 0 2px;
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .hint,
  .meta {
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 5px 6px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .row:hover:not(:disabled) {
    background: var(--ui-input);
  }

  .row:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .mark {
    display: inline-flex;
    width: 14px;
    flex: none;
    justify-content: center;
    color: var(--ui-text-3);
  }

  .grow {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .form {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    color: var(--ui-text-3);
    font-size: var(--ui-text-xs);
  }

  .inline {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }

  input[type='text'],
  textarea {
    box-sizing: border-box;
    width: 100%;
    padding: 4px 8px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-input);
    color: var(--ui-text);
    font: inherit;
    outline: none;
    resize: vertical;
  }

  .warning,
  .done {
    padding: 8px;
    border-radius: var(--ui-radius-sm);
    background: color-mix(in srgb, var(--ui-orange) 14%, transparent);
    color: var(--ui-text);
  }

  .warning button,
  .actions button {
    height: 24px;
    margin-top: 6px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-input);
    color: var(--ui-text);
    font: inherit;
    cursor: pointer;
  }

  .actions {
    display: flex;
    gap: 6px;
  }

  .actions .primary {
    background: var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  .actions button:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .done p {
    overflow-wrap: anywhere;
  }
</style>
