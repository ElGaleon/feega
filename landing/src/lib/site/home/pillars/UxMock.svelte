<script lang="ts">
  import './pillars.css';

  type Card = { name: string; x: number; y: number; w: number; h: number; stuck?: boolean };

  const CARDS: readonly Card[] = [
    { name: '/', x: 2, y: 4, w: 22, h: 16 },
    { name: '/pricing', x: 39, y: 2, w: 22, h: 16 },
    { name: '/signup', x: 39, y: 29, w: 22, h: 16, stuck: true },
    { name: '/docs', x: 2, y: 28, w: 22, h: 16 },
    { name: '/checkout', x: 76, y: 16, w: 22, h: 16 }
  ];

  const ARROWS = [
    'M24 12 C31 12 32 10 39 10',
    'M24 12 C32 12 31 37 39 37',
    'M13 20 L13 28',
    'M61 10 C69 10 68 22 76 22',
    'M61 37 C69 37 68 26 76 26'
  ];
</script>

<div class="pm ux" aria-hidden="true">
  <div class="pane flow">
    <div class="board">
      <svg viewBox="0 0 100 50" preserveAspectRatio="none">
        {#each ARROWS as d (d)}<path {d} vector-effect="non-scaling-stroke" />{/each}
      </svg>
      {#each CARDS as c (c.name)}
        <div class="card" class:stuck={c.stuck} style="left:{c.x}%;top:{c.y * 2}%;width:{c.w}%;height:{c.h * 2}%">
          <span class="name">{c.name}</span>
          <i class="bar w1"></i><i class="bar w2"></i><i class="bar w3"></i>
          {#if c.stuck}<b class="pin">stuck</b>{/if}
        </div>
      {/each}
      <span class="cursor"><b>M</b></span>
    </div>
  </div>

  <div class="side">
    <span class="label">Persona</span>
    <div class="who">
      <b class="av">M</b>
      <div><strong>Mia</strong><span class="muted">Head of design · phone</span></div>
    </div>
    <div class="chips"><span>Patience 2/5</span><span>Price 5/5</span></div>
    <p class="say">Asked for a card before showing me what it costs. I would leave here.</p>
    <span class="label">Verdict</span>
    <div class="verdict"><span>Blocker</span><span class="muted">/signup · would pay 20 € a month</span></div>
  </div>
</div>

<style>
  .flow {
    display: grid;
    place-items: center;
    padding: 20px;
    background: #101010;
  }

  .board {
    position: relative;
    width: 100%;
    aspect-ratio: 2 / 1;
    container-type: inline-size;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: #5a5a5a;
    stroke-width: 1.5;
  }

  .card {
    position: absolute;
    display: grid;
    align-content: start;
    gap: 5px;
    padding: 6px 8px;
    border: 1px solid var(--ui-divider);
    border-radius: 6px;
    background: var(--ui-panel);
  }

  .name {
    color: var(--ui-text-2);
    font-size: clamp(9px, 1.6cqw, 12px);
  }

  .bar {
    display: block;
    height: 4px;
    border-radius: 2px;
    background: #2e2e2e;
  }

  .w1 { width: 80%; background: #444; }
  .w2 { width: 55%; }
  .w3 { width: 68%; }

  .stuck {
    animation: stuck 9s infinite;
  }

  .pin {
    position: absolute;
    top: -9px;
    right: -6px;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--brand);
    color: #fff;
    font-size: 10px;
    opacity: 0;
    animation: pin 9s infinite;
  }

  .cursor {
    position: absolute;
    left: 13%;
    top: 24%;
    animation: walk 9s cubic-bezier(0.6, 0, 0.3, 1) infinite;
  }

  .cursor b {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50% 50% 50% 0;
    background: var(--ui-accent);
    color: #fff;
    font-size: 11px;
  }

  @keyframes walk {
    0%,
    6% { left: 13%; top: 24%; }
    32%,
    42% { left: 50%; top: 14%; }
    66%,
    92% { left: 50%; top: 78%; }
    100% { left: 13%; top: 24%; }
  }

  @keyframes stuck {
    0%,
    64% { border-color: var(--ui-divider); }
    70%,
    92% { border-color: var(--brand); }
    100% { border-color: var(--ui-divider); }
  }

  @keyframes pin {
    0%,
    66% { opacity: 0; transform: translateY(4px); }
    72%,
    92% { opacity: 1; transform: none; }
    100% { opacity: 0; }
  }

  .who {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .who strong {
    display: block;
    color: #fff;
    font-weight: 600;
  }

  .av {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--brand);
    color: #fff;
  }

  .chips {
    display: flex;
    gap: 6px;
  }

  .chips span {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--ui-input);
    font-size: 11px;
  }

  .say {
    margin: 0;
    color: #fff;
    animation: say 9s infinite;
  }

  .verdict {
    display: grid;
    gap: 2px;
    padding: 8px 10px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--ui-del) 14%, transparent);
    color: #ffa198;
    animation: say 9s infinite;
  }

  .muted {
    color: var(--ui-text-2);
  }

  @keyframes say {
    0%,
    66% { opacity: 0.2; }
    74%,
    92% { opacity: 1; }
    100% { opacity: 0.2; }
  }
</style>
