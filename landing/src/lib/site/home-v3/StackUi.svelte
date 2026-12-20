<script lang="ts">
  import { COLOR_ICONS } from './brand-icons';

  type StackItem = {
    name: string;
    icon: string;
    href?: string;
  };

  const EDITORS: readonly StackItem[] = [
    { name: 'VS Code', icon: COLOR_ICONS.VSCode, href: '/integrations/vscode' },
    { name: 'Cursor', icon: COLOR_ICONS.Cursor, href: '/integrations/cursor' },
    { name: 'Windsurf', icon: COLOR_ICONS.Windsurf, href: '/integrations/windsurf' },
    { name: 'VSCodium', icon: COLOR_ICONS.VSCodium, href: '/integrations/vscodium' },
    { name: 'npx feega', icon: COLOR_ICONS.Terminal }
  ];

  const FRAMEWORKS: readonly StackItem[] = [
    { name: 'SvelteKit', icon: COLOR_ICONS.SvelteKit, href: '/for/sveltekit' },
    { name: 'React', icon: COLOR_ICONS.React, href: '/for/react' },
    { name: 'Next.js', icon: COLOR_ICONS.NextJs, href: '/for/nextjs' },
    { name: 'Vue', icon: COLOR_ICONS.Vue, href: '/for/vue' },
    { name: 'Nuxt', icon: COLOR_ICONS.Nuxt },
    { name: 'Astro', icon: COLOR_ICONS.Astro },
    { name: 'Vite', icon: COLOR_ICONS.Vite },
    { name: 'Tailwind', icon: COLOR_ICONS.Tailwind, href: '/for/tailwind' }
  ];
</script>

<div class="bleed">
  <div class="inspector" aria-label="Supported editors and frameworks">
    <div class="top">
      <span class="plugin">feega-source-map</span>
      <span class="ok"><i aria-hidden="true"></i>0-config detection</span>
    </div>

    <div class="group">
      <span class="label">Editors &amp; CLI</span>
      <ul class="chips">
        {#each EDITORS as item (item.name)}
          <li>
            {#if item.href}
              <a href={item.href}>
                <span class="ico">{@html item.icon}</span>
                <span>{item.name}</span>
              </a>
            {:else}
              <span class="pill">
                <span class="ico">{@html item.icon}</span>
                <span>{item.name}</span>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    </div>

    <div class="group">
      <span class="label">Frameworks &amp; styling</span>
      <ul class="chips">
        {#each FRAMEWORKS as item (item.name)}
          <li>
            {#if item.href}
              <a href={item.href}>
                <span class="ico">{@html item.icon}</span>
                <span>{item.name}</span>
              </a>
            {:else}
              <span class="pill">
                <span class="ico">{@html item.icon}</span>
                <span>{item.name}</span>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  </div>
</div>

<style>
  .bleed {
    display: grid;
    padding: 4px 0 0 22px;
    overflow: hidden;
  }

  .inspector {
    display: grid;
    align-content: start;
    gap: 14px;
    width: calc(100% + 56px);
    min-height: calc(100% + 18px);
    padding: 0 0 18px;
    overflow: hidden;
    border-radius: 12px 0 0 0;
    background: #181818;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
    font-family: var(--sx-font);
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 68px 10px 14px;
    background: #1f1f1f;
  }

  .plugin {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: rgba(240, 238, 233, 0.72);
  }

  .ok {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    color: #4ade80;
  }

  .ok i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  .group {
    display: grid;
    gap: 8px;
    padding: 0 14px;
  }

  .label {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 9.5px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: rgba(240, 238, 233, 0.42);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  a,
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 11px;
    border-radius: 8px;
    background: #222222;
    color: var(--site-ink);
    font-size: 12.5px;
    text-decoration: none;
    white-space: nowrap;
    transition: background 0.15s ease;
  }

  a:hover {
    background: #2b2b2b;
  }

  .ico {
    display: inline-flex;
    width: 16px;
    height: 16px;
    flex: none;
  }

  .ico :global(svg) {
    width: 16px;
    height: 16px;
  }

  @media (min-width: 900px) {
    .bleed {
      padding: 4px 0 0 26px;
    }
  }
</style>
