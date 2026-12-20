<script lang="ts">
  import Cell from './Cell.svelte';
  import Head from './Head.svelte';
  import Crop from './Crop.svelte';
  import AgentLoop from './AgentLoop.svelte';
  import Visual from './Visual.svelte';
  import { LOGOS } from '../surface/logos';
  import { EDITORS, FRAMEWORKS, LEAD_AGENTS, WORKS_WITH_CLOSING } from '../home/works-with';
  import { lower } from '../lower';
  import { GITHUB_URL } from '../links';
  import { starCta } from '../install';
  import { eventAttrs } from '../analytics/attrs';

  const STACK = [...EDITORS, ...FRAMEWORKS];

  const GEMINI = LEAD_AGENTS.find((agent) => agent.name === 'Gemini')!.icon;

  const AGENTS = [
    { name: 'claude', icon: LOGOS.Claude },
    { name: 'codex', icon: LOGOS.Codex },
    { name: 'gemini', icon: GEMINI },
    { name: 'opencode', icon: LOGOS.OpenCode },
    { name: 'antigravity', icon: LOGOS.Antigravity }
  ];

  const AGENT_SHEET = { w: 1600, h: 900 };
  const CMS_SHEET = { w: 2560, h: 1680 };
  const COMPOSER = { x: 1170, y: 712, w: 380, h: 108 };
  const WORKING = { x: 1170, y: 182, w: 380, h: 80 };
  const PRESENCE_SHEET = { w: 730, h: 630 };
  const WHO_IS_HERE = { x: 0, y: 395, w: 730, h: 215 };
  const STUDIO_BAR = { x: 1000, y: 86, w: 700, h: 330 };
</script>

<section class="bento" id="bento" aria-labelledby="bento-title">
  <Head id="bento" title="everything else you need." lead="agents, your team, your stack. all in the same place." />

  <Cell span="big" title="your agent fixes it. you approve." copy="it edits the page. you swipe to approve.">
    <AgentLoop />
  </Cell>

  <Cell span="wide" title="works with your agent." copy="bring the one you already use.">
    <ul class="logos">
      {#each AGENTS as agent (agent.name)}
        <li><span class="icon">{@html agent.icon}</span>{agent.name}</li>
      {/each}
    </ul>
  </Cell>

  <Cell title="live presence." copy="see who is on the app.">
    <Crop src="/img/features/collab-people.webp" sheet={PRESENCE_SHEET} rect={WHO_IS_HERE} alt="Who is here on a live link, with an editor and a viewer" />
  </Cell>

  <Cell title="studios." copy="clients edit. you publish.">
    <Crop src="/site/hero/cms.webp" sheet={CMS_SHEET} rect={STUDIO_BAR} alt="Invite client, Changes and Publish buttons above the page fields in Feega content mode" />
  </Cell>

  <Cell title="team machines." copy="one machine for the whole team.">
    <Visual placeholder="team machines" />
  </Cell>

  <Cell title="talk." copy="say it out loud.">
    <Visual placeholder="talk: saying a change out loud" />
  </Cell>

  <Cell span="wide" title="open source." copy="your code stays yours. no lock-in.">
    <div class="open">
      <span class="gh">{@html LOGOS.GitHub}</span>
      <a href={GITHUB_URL} {...eventAttrs('github_click', { place: 'bento_open_source' })}>{starCta.label}</a>
    </div>
  </Cell>

  <Cell span="full" title="runs on your stack." copy="your editor, your framework, your styles.">
    <ul class="stack">
      {#each STACK as item (item.name)}
        <li><span class="icon">{@html item.icon}</span>{lower(item.name)}</li>
      {/each}
      <li class="more">{lower(WORKS_WITH_CLOSING)}</li>
    </ul>
  </Cell>

  <Cell span="wide" title="attach files in chat." copy="drop in a screenshot or a brief.">
    <Crop src="/img/integrations/vscode-shot-agent.webp" sheet={AGENT_SHEET} rect={COMPOSER} alt="The Feega agent chat box" />
  </Cell>

  <Cell span="wide" title="agents keep working." copy="even when the editor is closed.">
    <Crop src="/img/integrations/vscode-shot-agent.webp" sheet={AGENT_SHEET} rect={WORKING} alt="An agent reading and editing files" />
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

  .logos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .stack {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .stack li,
  .logos li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    background: #171717;
    color: #fff;
    font-size: 15px;
  }

  .stack .more {
    color: rgba(255, 255, 255, 0.55);
  }

  .icon {
    display: inline-flex;
    width: 20px;
    height: 20px;
  }

  .icon :global(svg) {
    width: 20px;
    height: 20px;
  }

  .open {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .gh {
    display: inline-flex;
    width: 44px;
    height: 44px;
    color: #fff;
  }

  .gh :global(svg) {
    width: 44px;
    height: 44px;
  }

  .open a {
    padding: 10px 18px;
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 999px;
    color: #fff;
    font-size: 16px;
  }

  .open a:hover {
    border-color: #2f6bff;
  }

  @media (min-width: 900px) {
    .bento {
      grid-template-columns: repeat(4, 1fr);
      grid-auto-rows: auto;
    }
  }
</style>
