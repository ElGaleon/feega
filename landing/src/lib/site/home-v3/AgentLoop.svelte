<div class="loop" aria-label="an agent fixing a page, then suggestions to approve with swipe">
  <div class="chat">
    <p class="ask">make the hero cta match the pricing button</p>
    <ul>
      <li class="s1"><i></i>read Hero.svelte</li>
      <li class="s2"><i></i>read Pricing.svelte</li>
      <li class="s3"><i></i>edit Hero.svelte</li>
    </ul>
    <div class="diff">
      <code class="minus">- &lt;a class="cta"&gt;</code>
      <code class="plus">+ &lt;a class="site-pill"&gt;</code>
    </div>
  </div>

  <div class="row">
    <div class="page">
      <b>Scent, slowly made.</b>
      <span class="cta">shop the collection</span>
    </div>

    <div class="swipe">
      <div class="card back">soften the radius</div>
      <div class="card front">make the cta a pill<u>approve</u></div>
    </div>
  </div>
</div>

<style>
  .loop {
    --cycle: 9s;
    display: grid;
    align-content: space-between;
    height: 100%;
    gap: 14px;
    font-family: var(--sx-font);
  }

  .chat {
    display: grid;
    gap: 8px;
    padding: 22px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    background: #171717;
    color: #fff;
    font-size: 16px;
  }

  .ask {
    margin: 0;
    padding: 8px 12px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.07);
    color: #fff;
  }

  ul {
    display: grid;
    gap: 3px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-family: 'Fragment Mono', monospace;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.75);
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    opacity: 0;
    animation: appear var(--cycle) infinite;
  }

  li i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #2f6bff;
  }

  .s2 { animation-delay: 0.6s; }
  .s3 { animation-delay: 1.2s; }
  .diff {
    display: grid;
    border-radius: 6px;
    overflow: hidden;
    font-family: 'Fragment Mono', monospace;
    font-size: 12px;
    opacity: 0;
    animation: appear var(--cycle) 1.8s infinite;
  }

  .diff code {
    padding: 3px 10px;
  }

  .minus {
    background: rgba(255, 64, 0, 0.22);
  }

  .plus {
    background: rgba(47, 107, 255, 0.28);
  }

  .row {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 14px;
    align-items: center;
  }

  .page {
    display: grid;
    gap: 12px;
    justify-items: start;
    padding: 24px;
    border-radius: 12px;
    background: #f4efe7;
    color: #1d1a16;
  }

  .page b {
    font-size: 24px;
    font-weight: 500;
    letter-spacing: -0.04em;
  }

  .cta {
    padding: 8px 16px;
    border-radius: 4px;
    background: #1d1a16;
    color: #fff;
    font-size: 13px;
    animation: pill var(--cycle) infinite;
  }

  .swipe {
    position: relative;
    height: 140px;
  }

  .card {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    padding: 12px;
    border-radius: 12px;
    background: #fff;
    color: #101010;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.02em;
    text-align: center;
  }

  .back {
    transform: scale(0.94) translateY(-8px);
    opacity: 0.6;
  }

  .front {
    animation: swipe var(--cycle) infinite;
  }

  u {
    position: absolute;
    top: 8px;
    left: 8px;
    padding: 2px 8px;
    border: 1.5px solid #2f6bff;
    border-radius: 4px;
    color: #2f6bff;
    font-size: 11px;
    text-decoration: none;
    animation: stamp var(--cycle) infinite;
  }

  @keyframes appear {
    0%, 8% { opacity: 0; transform: translateY(4px); }
    18%, 88% { opacity: 1; transform: none; }
    96%, 100% { opacity: 0; }
  }

  @keyframes pill {
    0%, 45% { border-radius: 4px; background: #1d1a16; }
    55%, 88% { border-radius: 999px; background: #ff4000; }
    96%, 100% { border-radius: 4px; background: #1d1a16; }
  }

  @keyframes swipe {
    0%, 60% { transform: none; opacity: 1; }
    80%, 100% { transform: translateX(130%) rotate(14deg); opacity: 0; }
  }

  @keyframes stamp {
    0%, 62% { opacity: 0; }
    74%, 82% { opacity: 1; }
    100% { opacity: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    li, .diff, .cta, .front, u {
      animation: none;
      opacity: 1;
    }

    u {
      opacity: 0;
    }

    .cta {
      border-radius: 999px;
      background: #ff4000;
    }
  }
</style>
