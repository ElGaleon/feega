<script lang="ts">
  import UxMock from './pillars/UxMock.svelte';
  import AgentsMock from './pillars/AgentsMock.svelte';

  const PILLARS = [
    {
      id: 'ux',
      eyebrow: 'ux',
      heading: 'see where visitors get stuck',
      lead: 'your whole app as a map of pages and paths. ai personas walk it, then report where they stall and whether they would pay.',
      Mock: UxMock
    },
    {
      id: 'agents',
      eyebrow: 'agents',
      heading: 'agents that talk to each other',
      lead: 'start a team in the canvas. they message each other and work in the background, with their chats pinned beside your page.',
      Mock: AgentsMock
    }
  ] as const;
</script>

<section class="pillars site-wide" id="ux-agents" aria-label="flows, personas and agents">
  {#each PILLARS as p (p.id)}
    {@const Mock = p.Mock}
    <article class="pillar" id={p.id} data-agent-id={`pillar-${p.id}`}>
      <header>
        <p class="eyebrow">{p.eyebrow}</p>
        <h2>{p.heading}</h2>
        <p class="lead">{p.lead}</p>
      </header>
      <Mock />
    </article>
  {/each}
</section>

<style>
  .pillars {
    display: grid;
    gap: var(--site-section);
    padding: var(--site-section) var(--site-gutter) 0;
    box-sizing: border-box;
    color: var(--site-ink);
  }

  .pillar {
    display: grid;
    gap: 40px;
    width: 100%;
    max-width: 1040px;
    margin: 0 auto;
    min-width: 0;
  }

  header {
    max-width: 560px;
  }

  p,
  h2 {
    margin: 0;
  }

  .eyebrow {
    color: #ff5100;
  }

  h2 {
    margin-top: 16px;
    font-size: 34px;
    line-height: 36px;
    letter-spacing: -0.04em;
    font-weight: 400;
  }

  .lead {
    margin-top: 16px;
    opacity: 0.7;
  }

  @media (min-width: 810px) {
    h2 {
      font-size: 40px;
      line-height: 42px;
    }
  }

  @media (min-width: 1200px) {
    h2 {
      font-size: 46px;
      line-height: 46px;
    }
  }
</style>
