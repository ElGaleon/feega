<script lang="ts">
  import { PenpotStep, type PenpotView } from '../host/penpot/penpot-view';
  import { DesignTool } from '../host/design-tool';
  import TokenImport from './TokenImport.svelte';

  type Props = { view: PenpotView | null; onread: (file: string, key?: string) => void; onapply: (keys: string[]) => void; onopen: (url: string) => void; onclose: () => void };

  let { view, onread, onapply, onopen, onclose }: Props = $props();

  const STEPS = ['File link', 'Access token', 'Review'];
  const NUMBER_OF_STEP: Record<PenpotStep, number> = { [PenpotStep.File]: 1, [PenpotStep.Key]: 2, [PenpotStep.Diff]: 3, [PenpotStep.Applied]: 3 };

  let file = $state('');
  let key = $state('');
  let loading = $state(false);

  const step = $derived(view?.step ?? PenpotStep.File);
  const asksKey = $derived(step === PenpotStep.Key);
  const ready = $derived(Boolean(file.trim() && (!asksKey || key.trim())));

  $effect(() => {
    if (view) {
      loading = false;
    }
  });

  function read(e: SubmitEvent) {
    e.preventDefault();
    loading = true;
    onread(file, asksKey ? key : undefined);
  }
</script>

<TokenImport tool={DesignTool.Penpot} steps={STEPS} current={NUMBER_OF_STEP[step]} phase={step} {view} {onapply} {onclose}>
  <p class="lead">Paste the address of a Penpot file.</p>
  <p class="muted">Works with design.penpot.app and with your own instance. No Feega account needed.</p>
  <form onsubmit={read}>
    <input type="text" placeholder="https://design.penpot.app/…" aria-label="Penpot file link" data-testid="penpot-file" bind:value={file} />
    {#if !asksKey}<button type="submit" class="primary" data-testid="penpot-read" disabled={!ready || loading}>{loading ? 'Reading' : 'Read tokens'}</button>{/if}
  </form>
  {#if asksKey && view?.instance}
    {@const instance = view.instance}
    <p class="muted">Create an access token in Penpot under Your account, Integrations. Feega keeps it on this computer and sends it only to {instance}.</p>
    <form onsubmit={read}>
      <input type="password" autocomplete="off" placeholder="Access token" aria-label="Penpot access token" data-testid="penpot-key" bind:value={key} />
      <button type="submit" class="primary" data-testid="penpot-read" disabled={!ready || loading}>{loading ? 'Reading' : 'Read tokens'}</button>
    </form>
    <button type="button" class="link" data-testid="penpot-visit" onclick={() => onopen(instance)}>Open Penpot</button>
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
