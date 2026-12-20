<script lang="ts">
  let { id, title, lead, align = 'left' }: { id: string; title: string; lead: string; align?: 'left' | 'center' } = $props();
</script>

<header class="head" class:center={align === 'center'}>
  <h2 id="{id}-title">{title}</h2>
  <p>{lead}</p>
</header>

<style>
  .head {
    display: grid;
    gap: 12px;
    max-width: 58ch;
    margin-bottom: 36px;
  }

  .head.center {
    margin-inline: auto;
    text-align: center;
  }

  h2 {
    margin: 0;
    font-family: var(--sx-font);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.04;
    color: #fff;
    font-size: clamp(32px, 8vw, 40px);
    text-wrap: balance;
  }

  p {
    margin: 0;
    font-size: 16.5px;
    line-height: 1.45;
    letter-spacing: -0.015em;
    color: rgba(255, 255, 255, 0.58);
  }

  @media (min-width: 900px) {
    .head {
      margin-bottom: 44px;
    }

    h2 {
      font-size: clamp(38px, 4vw, 48px);
    }

    p {
      font-size: 18.5px;
    }
  }
</style>
