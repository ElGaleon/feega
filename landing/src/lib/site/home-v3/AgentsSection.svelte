<script lang="ts">
  import Feature from './Feature.svelte';
  import Visual from './Visual.svelte';
  import { LOGOS } from '../surface/logos';
  import { LEAD_AGENTS } from '../home/works-with';

  const POINTS = ['suggestions you approve with swipe', 'attach files in chat', 'agents keep working when the editor is closed'];

  const GEMINI = LEAD_AGENTS.find((agent) => agent.name === 'Gemini')!.icon;

  const AGENTS = [
    { name: 'claude', icon: LOGOS.Claude },
    { name: 'codex', icon: LOGOS.Codex },
    { name: 'gemini', icon: GEMINI },
    { name: 'opencode', icon: LOGOS.OpenCode },
    { name: 'antigravity', icon: LOGOS.Antigravity }
  ];
</script>

<Feature id="agents" title="your agent fixes it. you approve." points={POINTS}>
  {#snippet visual()}
    <ul class="agents" aria-label="works with">
      {#each AGENTS as agent (agent.name)}
        <li><span class="icon">{@html agent.icon}</span>{agent.name}</li>
      {/each}
    </ul>
    <Visual src="/img/integrations/vscode-shot-agent.webp" alt="An agent changes the hero button and shows the change as a diff to approve" width={1600} height={900} />
    <Visual placeholder="swipe to approve suggestions" />
  {/snippet}
</Feature>

<style>
  .agents {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: var(--ui-radius-md, 6px);
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    font-size: 15px;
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
</style>
