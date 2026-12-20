<script lang="ts">
  import { onMount, tick, type Component } from 'svelte';
  import Ui from './real/Ui.svelte';
  import { AiState } from '../../../../../inspect/src/messages';
  import { ItemKind } from '../../../../../inspect/src/host/ai/transcript';
  import { ToolStatus } from '../../../../../inspect/src/host/ai/agent-session';
  import { ChatDetail } from '../../../../../inspect/src/chat-detail';
  import { ai, chatState } from '../../../../../inspect/src/webview/ai-state.svelte';
  import { chatDetail } from '../../../../../inspect/src/webview/chat-detail.svelte';

  const DIFF_BEFORE = ['.cta {', '  background: #ff5100;', '  border-radius: 6px;', '}'].join('\n');
  const DIFF_AFTER = ['.cta {', '  background: #2f6bff;', '  border-radius: 999px;', '}'].join('\n');

  let Panel = $state.raw<Component<any> | null>(null);
  let props = $state.raw<Record<string, unknown>>({});
  let root: HTMLElement | undefined = $state();

  onMount(async () => {
    const panelMod = await import('../../../../../inspect/src/webview/AiPanel.svelte');
    const store = chatState();

    ai.agents = [{ id: 'codex', label: 'your agent', installed: true, install: '', adapter: true }] as typeof ai.agents;
    ai.listed = true;
    chatDetail.level = ChatDetail.Full;

    store.agent = 'codex';
    store.state = AiState.Ready;
    store.items = [
      { kind: ItemKind.User, text: 'make the hero CTA blue and left-align the headline', context: null },
      { kind: ItemKind.Tool, tool: { id: 'r1', title: 'Read Hero.svelte', kind: 'read', status: ToolStatus.Done, diffs: [] } },
      {
        kind: ItemKind.Tool,
        tool: {
          id: 'e1',
          title: 'Edit Hero.svelte',
          kind: 'edit',
          status: ToolStatus.Done,
          diffs: [{ path: 'src/lib/Hero.svelte', before: DIFF_BEFORE, after: DIFF_AFTER }]
        }
      },
      { kind: ItemKind.Agent, text: 'Done. Updated Hero.svelte.' }
    ];

    props = { store, title: 'Designer', seed: 'feega', slug: 'feega', context: null, tohost: () => undefined, capture: async () => null };
    Panel = panelMod.default;
    await tick();

    root?.querySelectorAll<HTMLDetailsElement>('details[data-testid="ai-tool"]').forEach((tool) => {
      tool.open = tool.querySelector('.diff') !== null;
    });
  });
</script>

<article class="box">
  <header class="card-head">
    <h3>or let your agents build.</h3>
    <p>describe what you want in plain words — your agent reads components, writes clean diffs, and updates every breakpoint.</p>
  </header>

  <div class="editor" bind:this={root}>
    <div class="chat">
      <Ui>
        {#if Panel}
          <Panel {...props} />
        {/if}
      </Ui>
    </div>

    <div class="preview" aria-hidden="true">
      <div class="frame desktop">
        <span class="frame-head">Desktop 1440 <em class="ok">updated</em></span>
        <div class="page">
          <span class="kicker">aurel</span>
          <h4>scent, made for you.</h4>
          <p>Blended by hand in small runs.</p>
          <span class="cta">shop the collection</span>
        </div>
      </div>

      <div class="frame phone">
        <span class="frame-head">Phone 390</span>
        <div class="page mini">
          <h4>scent, made for you.</h4>
          <span class="cta">shop the collection</span>
        </div>
      </div>
    </div>
  </div>
</article>

<style>
  .box {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 18px;
    min-height: 0;
    height: 100%;
    padding: 22px;
    border-radius: 16px;
    background: #111;
    font-family: var(--sx-font);
  }

  .card-head {
    display: grid;
    gap: 6px;
  }

  h3 {
    margin: 0;
    font-size: 24px;
    font-weight: 400;
    font-variation-settings: 'wght' 400;
    letter-spacing: -0.04em;
    line-height: 1.08;
    color: var(--site-ink);
  }

  .card-head p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.45;
    color: color-mix(in srgb, var(--site-ink) 65%, transparent);
  }

  .editor {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    height: 480px;
    overflow: hidden;
    border-radius: 12px;
    background: #18181a;
  }

  .chat {
    min-width: 0;
    min-height: 0;
    height: 100%;
  }

  .chat :global(.rui) {
    border-radius: 0;
    box-shadow: none;
  }

  .chat :global([data-testid='ai-panel']) {
    height: 100%;
    padding-bottom: 10px;
  }

  .chat :global([data-testid='ai-thread']) {
    padding-bottom: 10px;
  }

  .chat :global([data-testid='chat-footer']) {
    display: none;
  }

  .preview {
    display: none;
    align-content: center;
    gap: 14px;
    padding: 20px 18px;
    overflow: hidden;
    border-left: 1px solid rgba(255, 255, 255, 0.08);
    background-color: #1c1c1e;
    background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px);
    background-size: 18px 18px;
  }

  .frame {
    display: grid;
    gap: 6px;
  }

  .frame-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    color: rgba(255, 255, 255, 0.55);
  }

  .ok {
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(47, 107, 255, 0.2);
    color: #8ab0ff;
    font-style: normal;
  }

  .page {
    display: grid;
    justify-items: start;
    gap: 8px;
    padding: 18px 16px;
    border-radius: 10px;
    background: #f7f5f0;
    color: #111;
    text-align: left;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.45);
  }

  .page.mini {
    width: 162px;
    padding: 14px 12px;
    gap: 8px;
  }

  .kicker {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #ff5100;
  }

  .page h4 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.05;
    color: #111;
  }

  .page.mini h4 {
    font-size: 15px;
  }

  .page p {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.35;
    color: rgba(17, 17, 17, 0.6);
  }

  .cta {
    display: inline-flex;
    align-items: center;
    padding: 7px 14px;
    border-radius: 999px;
    background: #2f6bff;
    color: #fff;
    font-size: 11.5px;
    font-weight: 600;
    white-space: nowrap;
  }

  .page.mini .cta {
    padding: 6px 11px;
    font-size: 10.5px;
  }

  @media (min-width: 560px) {
    .editor {
      grid-template-columns: 276px minmax(0, 1fr);
    }

    .preview {
      display: grid;
    }
  }

  @media (min-width: 1100px) {
    .editor {
      grid-template-columns: 310px minmax(0, 1fr);
      min-height: 0;
      height: 100%;
    }
  }
</style>
