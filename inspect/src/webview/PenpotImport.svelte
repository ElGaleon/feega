<script lang="ts">
  import { untrack } from 'svelte';
  import { KeySource } from '../host/penpot/credentials';
  import { EnvConsent, PenpotStep, type PenpotView } from '../host/penpot/penpot-view';
  import { DesignTool } from '../host/design-tool';
  import TokenImport from './TokenImport.svelte';

  type Props = { view: PenpotView | null; onkey: (instance: string, key: string) => void; onread: (file: string, consent?: EnvConsent) => void; onapply: (keys: string[]) => void; onopen: (url: string) => void; onclose: () => void };

  let { view, onkey, onread, onapply, onopen, onclose }: Props = $props();

  const DEFAULT_INSTANCE = 'https://design.penpot.app';
  const STEPS = ['Access token', 'File link', 'Review'];
  const NUMBER_OF_STEP: Record<PenpotStep, number> = { [PenpotStep.Key]: 1, [PenpotStep.File]: 2, [PenpotStep.Diff]: 3, [PenpotStep.Applied]: 3 };
  const SOURCE_TEXT: Record<KeySource, string> = {
    [KeySource.Typed]: 'Using the token you typed.',
    [KeySource.Env]: 'Using PENPOT_TOKEN from .env.',
    [KeySource.Local]: 'Using the token saved on this computer.'
  };

  let instance = $state(DEFAULT_INSTANCE);
  let file = $state('');
  let key = $state('');
  let loading = $state(false);
  let changingKey = $state(false);

  const step = $derived(changingKey ? PenpotStep.Key : (view?.step ?? PenpotStep.Key));

  $effect(() => {
    if (!view) {
      return;
    }

    const shown = view;
    untrack(() => {
      loading = false;
      changingKey = false;
      instance = shown.instance ?? instance;
      file = shown.url ?? file;
    });
  });

  function saveKey(e: SubmitEvent) {
    e.preventDefault();
    loading = true;
    onkey(instance, key);
  }

  function read(e?: SubmitEvent, consent?: EnvConsent) {
    e?.preventDefault();
    loading = true;
    onread(file, consent);
  }
</script>

<TokenImport tool={DesignTool.Penpot} steps={STEPS} current={NUMBER_OF_STEP[step]} phase={step} view={changingKey ? null : view} {onapply} {onclose}>
  {#if step === PenpotStep.Key}
    <p class="lead">Add a Penpot access token.</p>
    <p class="muted">Create one in Penpot under Your account, Integrations, or set PENPOT_TOKEN in .env. Feega keeps it on this computer and sends it only to {instance}.</p>
    <form onsubmit={saveKey}>
      <input type="text" placeholder={DEFAULT_INSTANCE} aria-label="Penpot address" data-testid="penpot-instance" bind:value={instance} />
      <input type="password" autocomplete="off" placeholder="Access token" aria-label="Penpot access token" data-testid="penpot-key" bind:value={key} />
      <button type="submit" class="primary" data-testid="penpot-save-key" disabled={!instance.trim() || !key.trim() || loading}>Continue</button>
    </form>
    <button type="button" class="link" data-testid="penpot-visit" onclick={() => onopen(instance)}>Open Penpot</button>
  {:else}
    <p class="lead">Paste the address of a Penpot file.</p>
    <p class="muted">Works with design.penpot.app and with your own instance. No Feega account needed.</p>
    <form onsubmit={read}>
      <input type="text" placeholder="https://design.penpot.app/…" aria-label="Penpot file link" data-testid="penpot-file" bind:value={file} />
      <button type="submit" class="primary" data-testid="penpot-read" disabled={!file.trim() || loading}>{loading ? 'Reading' : 'Read tokens'}</button>
    </form>
    {#if view?.envFor}
      <p class="muted" data-testid="penpot-env-for">PENPOT_TOKEN in .env is meant for {view.envFor}. Send it to {view.instance} anyway, or use another token.</p>
      <button type="button" data-testid="penpot-send-anyway" disabled={loading} onclick={() => read(undefined, EnvConsent.Granted)}>Send it anyway</button>
    {/if}
    {#if view?.keyFrom}<p class="muted" data-testid="penpot-key-from">{SOURCE_TEXT[view.keyFrom]}</p>{/if}
    <button type="button" class="link" data-testid="penpot-other-key" onclick={() => (changingKey = true)}>Use another token</button>
  {/if}
</TokenImport>

<style>
  .link {
    align-self: flex-start;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-text-2);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
</style>
