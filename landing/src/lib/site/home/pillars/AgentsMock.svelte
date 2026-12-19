<script lang="ts">
  import './pillars.css';
</script>

<div class="pm ag" aria-hidden="true">
  <div class="pane page">
    <div class="nav"><b>Lumen</b><span>Product</span><span>Pricing</span></div>
    <div class="stage">
      <h4 class="long">Design and ship your whole product from one place</h4>
      <h4 class="short">Design in your codebase</h4>
      <i class="cta">Download</i>
    </div>
  </div>

  <div class="side">
    <div class="tabs"><span class="on">Layout agent</span><span>Copy agent</span><span class="muted">+ Add agent</span></div>
    <div class="msg m1"><b class="av a">L</b><p>The hero heading wraps to three lines on phone.</p></div>
    <div class="msg m2"><b class="av b">C</b><p>@Layout shorter copy fixes it. Applying now.</p></div>
    <div class="diff mono m3">
      <span class="muted">Hero.svelte</span>
      <span class="del">- Design and ship your whole product…</span>
      <span class="add">+ Design in your codebase</span>
    </div>
    <div class="msg m4"><b class="av a">L</b><p>Two lines. Checked on phone.</p></div>
  </div>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    min-height: 280px;
    background: #101010;
  }

  .nav {
    display: flex;
    gap: 20px;
    padding: 14px 20px;
    color: var(--ui-text-2);
  }

  .nav b {
    margin-right: auto;
    color: #fff;
    font-size: 15px;
  }

  .stage {
    position: relative;
    display: grid;
    flex: 1;
    align-content: center;
    justify-items: center;
    gap: 16px;
    padding: 24px;
    text-align: center;
  }

  h4 {
    grid-area: 1 / 1;
    max-width: 420px;
    margin: 0;
    color: #fff;
    font-family: 'Instrument Serif', Georgia, serif;
    font-weight: 400;
    font-size: 44px;
    line-height: 1;
    letter-spacing: -0.04em;
  }

  .stage {
    grid-template-rows: auto auto;
  }

  .long {
    animation: long 12s infinite;
  }

  .short {
    animation: short 12s infinite;
  }

  .cta {
    grid-row: 2;
    padding: 8px 20px;
    border-radius: 999px;
    background: var(--brand);
    color: #fff;
    font-style: normal;
    font-weight: 600;
  }

  .tabs {
    display: flex;
    gap: 6px;
  }

  .tabs span {
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--ui-input);
    font-size: 11px;
  }

  .tabs .on {
    background: var(--ui-accent);
    color: #fff;
  }

  .muted {
    color: var(--ui-text-2);
  }

  .msg {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    opacity: 0;
  }

  .msg p {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--ui-input);
    color: #fff;
  }

  .av {
    flex: none;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    color: #fff;
    font-size: 11px;
  }

  .a { background: var(--ui-accent); }
  .b { background: var(--brand); }

  .diff {
    display: grid;
    gap: 2px;
    opacity: 0;
  }

  .diff span {
    padding: 3px 8px;
    border-radius: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .del {
    background: color-mix(in srgb, var(--ui-del) 16%, transparent);
    color: #ffa198;
  }

  .add {
    background: color-mix(in srgb, var(--ui-add) 16%, transparent);
    color: #7ee787;
  }

  .m1 { animation: m1 12s infinite; }
  .m2 { animation: m2 12s infinite; }
  .m3 { animation: m3 12s infinite; }
  .m4 { animation: m4 12s infinite; }

  @keyframes m1 {
    0%,
    4% { opacity: 0; transform: translateY(6px); }
    8%,
    92% { opacity: 1; transform: none; }
    100% { opacity: 0; }
  }

  @keyframes m2 {
    0%,
    22% { opacity: 0; transform: translateY(6px); }
    26%,
    92% { opacity: 1; transform: none; }
    100% { opacity: 0; }
  }

  @keyframes m3 {
    0%,
    40% { opacity: 0; transform: translateY(6px); }
    44%,
    92% { opacity: 1; transform: none; }
    100% { opacity: 0; }
  }

  @keyframes m4 {
    0%,
    62% { opacity: 0; transform: translateY(6px); }
    66%,
    92% { opacity: 1; transform: none; }
    100% { opacity: 0; }
  }

  @keyframes long {
    0%,
    52% { opacity: 1; }
    56%,
    94% { opacity: 0; }
    100% { opacity: 1; }
  }

  @keyframes short {
    0%,
    52% { opacity: 0; }
    56%,
    92% { opacity: 1; }
    100% { opacity: 0; }
  }

  .ag :global(.side) {
    min-height: 300px;
  }
</style>
