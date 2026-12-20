<script lang="ts">
  import Scene from './Scene.svelte';
  import DesignChat from './DesignChat.svelte';
  import DesignCanvas from './DesignCanvas.svelte';
  import DesignInspector from './DesignInspector.svelte';
</script>

<Scene id="design" label="design" height={340}>
  <div class="editor">
    <DesignChat />
    <div class="stage">
      <header class="banner">
        <h2>design by hand, or with your agent.</h2>
        <p>click any element on your running app to edit layout, type, and color straight in code.</p>
      </header>
      <DesignCanvas />
    </div>
    <DesignInspector />
  </div>
</Scene>

<style>
  .editor {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    background: #101012;
  }

  .stage {
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    min-width: 0;
    min-height: 0;
    background: var(--ui-canvas-bg, #19191b);
  }

  .banner {
    z-index: 3;
    display: grid;
    gap: 4px;
    padding: 14px 20px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(16, 16, 18, 0.92);
    font-family: var(--sx-font);
  }

  .banner h2 {
    margin: 0;
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.1;
    color: #fff;
  }

  .banner p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.35;
    color: rgba(255, 255, 255, 0.56);
  }

  @media (min-width: 900px) {
    .editor {
      grid-template-columns: 340px 1fr;
      grid-template-rows: 1fr;
    }

    .banner {
      padding: calc(var(--site-bar-top, 56px) + 14px) 24px 14px;
    }

    .banner h2 {
      font-size: 22px;
    }

    .banner p {
      font-size: 14px;
    }
  }

  @media (min-width: 1120px) {
    .editor {
      grid-template-columns: 340px 1fr 280px;
    }
  }
</style>
