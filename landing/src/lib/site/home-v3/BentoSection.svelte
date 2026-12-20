<script lang="ts">
  import Cell from './Cell.svelte';
  import Head from './Head.svelte';
  import Backdrop from './Backdrop.svelte';
  import { Scene as PixelScene } from '../home/dither';
  import PanelCell from './real/PanelCell.svelte';
  import DeckCell from './real/DeckCell.svelte';
  import PresenceCell from './real/PresenceCell.svelte';
  import StudioCell from './real/StudioCell.svelte';
  import TalkCell from './real/TalkCell.svelte';
  import ConnectorsUi from './ConnectorsUi.svelte';
  import MachinesUi from './MachinesUi.svelte';
  import RepoUi from './RepoUi.svelte';
  import { Scene } from './real/chat-demo.svelte';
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
  <Head id="bento" title="everything else you need." lead="agents, your team, your stack. all in the same place." />

  <Cell span="big" title="your agent fixes it. you approve." copy="it edits the page. you swipe to approve.">
    <div class="pair">
      <PanelCell scene={Scene.Edit} title="Designer" seed="feega" height={456} />
      <DeckCell />
    </div>
  </Cell>

  <Cell span="wide" title="works with any provider." copy="bring claude, codex, gemini, opencode, antigravity — whichever you use.">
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
    </div>
  </Cell>

  <Cell title="live presence." copy="real-time cursors and edits on the same codebase.">
    <PresenceCell />
  </Cell>

  <Cell title="talk." copy="say it out loud.">
    <TalkCell />
  </Cell>

  <Cell span="wide" title="connected to your apps." copy="agents read analytics, issues, and designs — and push changes back.">
    <ConnectorsUi />
  </Cell>

  <Cell span="wide" title="secure remote relay." copy="share local projects safely over an encrypted relay for real-time team collab.">
    <MachinesUi />
  </Cell>

  <Cell span="wide" title="studios." copy="clients edit copy and review changes. you publish.">
    <StudioCell />
  </Cell>

  <Cell span="wide" title="agents keep working." copy="proactive loops keep running, even when the editor is closed.">
    <PanelCell scene={Scene.Background} title="Growth Agent" seed="growth-agent" height={310} />
  </Cell>

  <Cell span="wide" title="open source. local-first." copy="runs on your repo locally — or self-host it wherever you want.">
    <RepoUi />
  </Cell>

  <Cell span="wide" title="runs on your stack." copy="your editor, your framework, your styles.">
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
    gap: 12px;
  }

  .bento :global(.head) {
    grid-column: 1 / -1;
  }

  .agent-box {
    position: relative;
    display: grid;
    align-items: center;
    padding: 12px 10px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    background: #0d0d10;
  }

  .agent-pixel {
    position: absolute;
    inset: 0;
    opacity: 0.28;
    pointer-events: none;
  }

  .logos {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
    align-self: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 600px) {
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
    padding: 15px 4px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 12px;
    background: rgba(16, 16, 20, 0.88);
    color: #fff;
    transition: border-color 0.2s ease, background 0.2s ease;
  }

  .logos li:hover {
    border-color: rgba(255, 255, 255, 0.24);
    background: rgba(24, 24, 30, 0.94);
  }

  .logos .icon,
  .logos .icon :global(svg) {
    width: 26px;
    height: 26px;
  }

  .agent-name {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10px;
    letter-spacing: 0;
    color: rgba(255, 255, 255, 0.62);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .pair {
    display: grid;
    gap: 12px;
    align-content: stretch;
  }

  @media (min-width: 900px) {
    .pair {
      grid-template-columns: minmax(0, 4fr) minmax(0, 5fr);
      align-items: stretch;
    }
  }

  .stack {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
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
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    background: #141417;
    color: rgba(255, 255, 255, 0.92);
    font-size: 14px;
    letter-spacing: -0.01em;
    transition: border-color 0.15s ease, background 0.15s ease;
  }

  .stack li:hover {
    border-color: rgba(255, 255, 255, 0.16);
    background: #19191d;
  }

  .stack .more {
    border-style: dashed;
    border-color: rgba(255, 255, 255, 0.14);
    background: transparent;
    color: rgba(255, 255, 255, 0.52);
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
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-auto-rows: auto;
      gap: 16px;
    }
  }
</style>
