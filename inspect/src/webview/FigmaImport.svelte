<script lang="ts">
  import { FigmaStep, type FigmaView } from '../host/figma-view';
  import { DesignTool } from '../host/design-tool';
  import TokenImport from './TokenImport.svelte';
  import { FLOW_STEPS, connectLabel, connectedLabel, flowStepOf } from './figma-import-copy';

  type Props = { view: FigmaView | null; onsignin: () => void; onconnect: () => void; ondiff: (file: string) => void; onapply: (keys: string[]) => void; onrecheck: () => void; onclose: () => void };

  let { view, onsignin, onconnect, ondiff, onapply, onrecheck, onclose }: Props = $props();

  const POLL_MS = 3000;

  let file = $state('');
  let waiting = $state(false);
  let loading = $state(false);

  $effect(() => {
    loading = view === null;
  });

  $effect(() => {
    if (view?.step === FigmaStep.Connected) {
      waiting = false;
    }
    if (!waiting) {
      return;
    }
    const timer = setInterval(onrecheck, POLL_MS);
    return () => clearInterval(timer);
  });

  function connect() {
    waiting = true;
    onconnect();
  }

  function read() {
    loading = true;
    ondiff(file);
  }
</script>

<TokenImport tool={DesignTool.Figma} steps={FLOW_STEPS} current={view ? flowStepOf(view.step) : 1} phase={view?.step ?? 'loading'} {view} {onapply} {onclose}>
  {#if view === null}
    <p class="muted">Checking your Feega account</p>
  {:else if view.step === FigmaStep.SignedOut}
    <p class="lead">Sign in to Feega to import tokens.</p>
    <p class="muted">The rest of the app works without an account.</p>
    <button type="button" class="primary" data-testid="figma-signin" onclick={onsignin}>Sign in</button>
  {:else if view.step === FigmaStep.Disconnected}
    {#if view.canManage}
      <p class="lead">One Figma connection serves the whole team.</p>
      <p class="muted">You approve access in Figma once. Nobody pastes a token.</p>
      <button type="button" class="primary" data-testid="figma-connect" onclick={connect}>{waiting ? 'Waiting for Figma' : connectLabel(view.team)}</button>
    {:else}
      <p class="lead">Figma is not connected{view.team ? ` for ${view.team}` : ''}.</p>
      <p class="muted">Ask an owner, admin or developer to connect it.</p>
    {/if}
  {:else if view.step === FigmaStep.Connected}
    <p class="status" data-testid="figma-connected"><i class="dot"></i>{connectedLabel(view.connectedBy)}{view.team ? ` for ${view.team}` : ''}</p>
    <form onsubmit={(e) => { e.preventDefault(); read(); }}>
      <input type="text" placeholder="https://www.figma.com/design/…" aria-label="Figma file link" data-testid="figma-file" bind:value={file} />
      <button type="submit" class="primary" data-testid="figma-read" disabled={!file.trim() || loading}>{loading ? 'Reading' : 'Read tokens'}</button>
    </form>
  {/if}
</TokenImport>
