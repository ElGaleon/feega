<script lang="ts">
  import Cell from './Cell.svelte';
  import Head from './Head.svelte';
  import Backdrop from './Backdrop.svelte';
  import { Scene as PixelScene } from '../home/dither';
  import TalkCell from './real/TalkCell.svelte';
  import ConnectorsUi from './ConnectorsUi.svelte';
  import TeamRelayUi from './TeamRelayUi.svelte';
  import RepoUi from './RepoUi.svelte';
  import { LOGOS } from '../surface/logos';
  import { EDITORS, FRAMEWORKS, LEAD_AGENTS, WORKS_WITH_CLOSING } from '../home/works-with';
  import { lower } from '../lower';

  const STACK = [...EDITORS, ...FRAMEWORKS];

  const GEMINI = LEAD_AGENTS.find((agent) => agent.name === 'Gemini')!.icon;

  const AGENTS = [
    { name: 'claude', icon: LOGOS.Claude },
    { name: 'codex', icon: LOGOS.Codex },
    { name: 'gemini', icon: GEMINI },
    { name: 'opencode', icon: LOGOS.OpenCode },
    { name: 'antigravity', icon: LOGOS.Antigravity }
  ];
</script>

<section class="bento" id="bento" aria-labelledby="bento-title">
  <Head id="bento" title="built for your team, your tools, and your stack." lead="bring your own provider, connect your apps, collaborate over a secure relay, and keep full control of your code." />

  <Cell span="three" title="works with any provider." copy="bring claude, codex, gemini, opencode, or antigravity — no Feega credits or markup.">
    <div class="agent-box">
      <div class="agent-pixel" aria-hidden="true"><Backdrop scene={PixelScene.Tiles} /></div>
      <ul class="logos">
        {#each AGENTS as agent (agent.name)}
          <li aria-label={agent.name}>
            <span class="icon">{@html agent.icon}</span>
            <span class="agent-name">{agent.name}</span>
          </li>
        {/each}
      </ul>
      <div class="agent-foot">
        <span>your keys</span>
        <span>your subscription</span>
        <span>0 markup</span>
      </div>
    </div>
  </Cell>

  <Cell span="three" title="connected to your apps." copy="proactive agents read analytics, issues, and designs — and push changes straight back.">
    <ConnectorsUi />
  </Cell>

  <Cell span="four" title="built for teams. remote &amp; real-time." copy="share local projects over an encrypted E2E relay, edit together live, and let clients update copy in studios.">
    <TeamRelayUi />
  </Cell>

  <Cell span="two" title="talk to your canvas." copy="speak edits out loud while you inspect.">
    <TalkCell />
  </Cell>

  <Cell span="three" title="open source. local-first." copy="runs directly on your machine with zero lock-in — or self-host it wherever you want.">
    <RepoUi />
  </Cell>

  <Cell span="three" title="runs on your stack." copy="your editor, your framework, your styles — no migration required.">
    <ul class="stack">
      {#each STACK as item (item.name)}
        <li><span class="icon">{@html item.icon}</span>{lower(item.name)}</li>
      {/each}
      <li class="more">{lower(WORKS_WITH_CLOSING)}</li>
    </ul>
  </Cell>
</section>

<style>
  .bento {
    display: grid;
    gap: 14px;
  }

  .bento :global(.head) {
    grid-column: 1 / -1;
  }

  .agent-box {
    position: relative;
    display: grid;
    grid-template-rows: 1fr auto;
    gap: 14px;
    padding: 16px 14px 14px;
    overflow: hidden;
    border: 1px solid #262626;
    border-radius: 12px;
    background: #0b0b0b;
  }

  .agent-pixel {
    position: absolute;
    inset: 0;
    opacity: 0.52;
    pointer-events: none;
  }

  .logos {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(84px, 1fr));
    align-self: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 560px) {
    .logos {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }

  .logos li {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 16px 4px;
    border: 1px solid #2a2a2a;
    border-radius: 10px;
    background: rgba(11, 11, 11, 0.92);
    color: var(--site-ink);
    transition: border-color 0.2s ease, background 0.2s ease;
  }

  .logos li:hover {
    border-color: #ff5100;
    background: #111;
  }

  .logos .icon,
  .logos .icon :global(svg) {
    width: 24px;
    height: 24px;
  }

  .agent-name {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0;
    color: color-mix(in srgb, var(--site-ink) 70%, transparent);
    text-align: center;
    white-space: nowrap;
  }

  .agent-foot {
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    margin: 0 -14px -14px;
    padding: 10px 14px;
    border-top: 1px solid #242424;
    background: rgba(11, 11, 11, 0.9);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: color-mix(in srgb, var(--site-ink) 74%, transparent);
  }

  .stack {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
    align-content: space-between;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .stack li {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 10px 12px;
    border: 1px solid #262626;
    border-radius: 10px;
    background: #0b0b0b;
    color: var(--site-ink);
    font-size: 14px;
    letter-spacing: -0.01em;
    transition: border-color 0.15s ease, background 0.15s ease;
  }

  .stack li:hover {
    border-color: var(--site-line);
    background: #161616;
  }

  .stack .more {
    border-style: dashed;
    border-color: var(--site-line);
    background: transparent;
    color: color-mix(in srgb, var(--site-ink) 55%, transparent);
  }

  .icon {
    display: inline-flex;
    flex: none;
    width: 18px;
    height: 18px;
  }

  .icon :global(svg) {
    width: 18px;
    height: 18px;
  }

  @media (min-width: 900px) {
    .bento {
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 16px;
    }
  }
</style>
