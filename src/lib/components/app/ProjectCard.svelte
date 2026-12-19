<script lang="ts">
  import { _ } from 'svelte-i18n';
  import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
  import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
  import { sharePathOf } from '$lib/cloud/links';
  import { PresenceKind, type ProjectCard } from '$lib/projects/card';
  import { CardAction, actionsOf } from '$lib/projects/card-actions';
  import { desktopLinkOf, projectPathOf } from '$lib/projects/paths';
  import { presenceText } from '$lib/projects/presence-text';
  import { agoAt } from '../../../../packages/desktop-ui/src/ago';
  import { frameworkIconPath } from '../../../../packages/desktop-ui/src/framework-logo';

  const COPIED_MS = 1500;

  let { project, now = new Date() }: { project: ProjectCard; now?: Date } = $props();

  let copied = $state(false);
  let card = $state<HTMLElement | null>(null);

  const browserHref = $derived(project.repo ? `${projectPathOf(project.repo)}${project.branch ? `?${new URLSearchParams({ ref: project.branch })}` : ''}` : null);
  const desktopHref = $derived(desktopLinkOf(project.repo, project.branch));
  const where = $derived([project.repo, project.branch].filter(Boolean).join(' · '));
  const actions = $derived(actionsOf(project));
  const icon = $derived(project.framework ? frameworkIconPath(project.framework) : null);
  const rowMeta = $derived([project.lastEditor, agoAt(Date.parse(project.at), now.getTime())].filter(Boolean).join(' · '));
  const rowActions = $derived([actions.primary, ...actions.overflow]);
  const menuHost = $derived(card?.closest('.fd')?.querySelector<HTMLElement>('.menu-host') ?? undefined);

  async function copyLive() {
    await navigator.clipboard.writeText(`${location.origin}${sharePathOf(project.liveLinkId ?? '')}`);
    copied = true;
    setTimeout(() => (copied = false), COPIED_MS);
  }
</script>

{#snippet items(list: CardAction[])}
  {#each list as action (action)}
    {#if action === CardAction.OpenBrowser}
      <DropdownMenu.Item><a class="entry" href={browserHref} target="_blank" rel="noopener" data-sveltekit-reload>{$_('app.projects.openBrowser')}</a></DropdownMenu.Item>
    {:else if action === CardAction.OpenDesktop}
      <DropdownMenu.Item><a class="entry" href={desktopHref}>{$_('app.projects.openDesktop')}</a></DropdownMenu.Item>
    {:else}
      <DropdownMenu.Item onSelect={copyLive}><span class="entry">{copied ? $_('app.links.copied') : $_('app.projects.copyLive')}</span></DropdownMenu.Item>
    {/if}
  {/each}
{/snippet}

<article class="card" data-testid="project-card" bind:this={card}>
  <div class="thumb" class:blank={!project.thumbnail} data-testid="project-thumb">
    {#if project.thumbnail}
      <img src={project.thumbnail} alt="" loading="lazy" />
    {:else if icon}
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={icon} /></svg>
    {/if}
  </div>

  <div class="row-text">
    <h3>{project.name}</h3>
    <p>{rowMeta}</p>
    <a class="row-link" href={browserHref ?? desktopHref} aria-label={project.name} data-sveltekit-reload></a>
  </div>

  <DropdownMenu.Root>
    <DropdownMenu.Trigger class="row-more" aria-label={$_('app.projects.more')} data-testid="row-more"><EllipsisIcon size={20} /></DropdownMenu.Trigger>
    <DropdownMenu.Content align="end" class="fd-menu" portalProps={{ to: menuHost }}>
      {@render items(rowActions)}
    </DropdownMenu.Content>
  </DropdownMenu.Root>

  <div class="top">
    <h2>{project.name}</h2>
    {#if where}<p class="where">{where}</p>{/if}

    <ul class="presence">
      {#each project.presence as presence, i (i)}
        <li data-kind={presence.kind}>
          {#if 'avatar' in presence && presence.avatar}
            <img class="presence-face" src={presence.avatar} alt="" referrerpolicy="no-referrer" />
          {:else}
            <span class="dot" class:idle={presence.kind === PresenceKind.Idle}></span>
          {/if}
          {presenceText(presence, now)}
        </li>
      {/each}
    </ul>

    {#if !browserHref}<p class="hint">{$_('app.projects.pushToOpen')}</p>{/if}

    <div class="actions">
      {#if actions.primary === CardAction.OpenBrowser}
        <a class="action" href={browserHref} target="_blank" rel="noopener" data-sveltekit-reload>{$_('app.projects.openBrowser')}</a>
      {:else}
        <a class="action" href={desktopHref}>{$_('app.projects.openDesktop')}</a>
      {/if}

      {#if actions.overflow.length}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger class="more" aria-label={$_('app.projects.more')} data-testid="card-more"><EllipsisIcon size={16} /></DropdownMenu.Trigger>
          <DropdownMenu.Content align="start" class="fd-menu" portalProps={{ to: menuHost }}>
            {@render items(actions.overflow)}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      {/if}
    </div>
  </div>

  <div class="meta">
    {#if project.framework}
      <span class="badge">
        {#if icon}<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={icon} /></svg>{/if}
        <span>{project.framework}</span>
      </span>
    {/if}
    <span>{agoAt(Date.parse(project.at), now.getTime())}</span>
  </div>
</article>

<style>
  .card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 40px;
    min-width: 0;
    min-height: 192px;
    padding: 24px;
    border: 1px solid var(--sx-line);
    border-radius: var(--sx-radius-xl);
    background: var(--fd-card);
    color: #fff;
  }

  .top {
    min-width: 0;
  }

  .thumb {
    order: -1;
    overflow: hidden;
    margin: -24px -24px 0;
    aspect-ratio: 16 / 10;
    border-radius: var(--sx-radius-xl) var(--sx-radius-xl) 0 0;
    background: #101010;
  }

  .thumb.blank {
    display: none;
  }

  .thumb img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
  }

  .row-text,
  .card :global(.row-more) {
    display: none;
  }

  h2 {
    margin: 0;
    overflow: hidden;
    font-size: 26px;
    font-weight: var(--sx-w-body);
    letter-spacing: var(--sx-track-title);
    line-height: 1.05;
    text-overflow: ellipsis;
    text-transform: lowercase;
    white-space: nowrap;
  }

  .where {
    margin: 10px 0 0;
    overflow: hidden;
    font-family: var(--sx-mono);
    font-size: 12px;
    color: var(--sx-ink-3);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .presence {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    font-size: 13px;
    line-height: 1.3;
    color: var(--sx-ink-2);
  }

  .presence li {
    display: flex;
    align-items: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dot {
    flex: none;
    width: 7px;
    height: 7px;
    margin-right: 8px;
    border-radius: 50%;
    background: #3ecf6e;
  }

  .presence-face {
    flex: none;
    width: 16px;
    height: 16px;
    margin-right: 8px;
    border-radius: 50%;
    object-fit: cover;
  }

  .dot.idle {
    background: var(--sx-ink-3);
  }

  .actions {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
  }

  .actions :global(.more) {
    display: grid;
    flex: none;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: none;
    color: #fff;
    cursor: pointer;
  }

  .actions :global(.more:hover) {
    border-color: #fff;
  }

  .entry {
    display: block;
    color: inherit;
    text-decoration: none;
    text-transform: lowercase;
  }

  .action {
    display: inline-flex;
    align-items: center;
    min-height: 30px;
    padding: 0 14px;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: none;
    color: #fff;
    font: inherit;
    font-size: 13px;
    text-decoration: none;
    text-transform: lowercase;
    white-space: nowrap;
    cursor: pointer;
    transition: border-color 150ms var(--fd-ease);
  }

  .action:hover {
    border-color: #fff;
  }

  .action:focus-visible {
    outline: 2px solid var(--sx-accent);
    outline-offset: 2px;
  }

  .hint {
    margin: 12px 0 0;
    font-size: 12px;
    color: var(--sx-ink-3);
  }

  .meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 26px;
    font-size: 13px;
    color: var(--sx-ink-3);
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 3px 9px 3px 7px;
    border-radius: var(--sx-radius-md);
    background: var(--sx-pill);
    color: #fff;
    font-size: 13px;
    text-transform: lowercase;
  }

  .badge svg {
    width: 14px;
    height: 14px;
  }

  @media (max-width: 767.98px) {
    .card {
      position: relative;
      display: grid;
      grid-template-columns: 90px minmax(0, 1fr) auto;
      align-items: center;
      gap: 16px;
      min-height: 0;
      padding: 10px 0;
      border: 0;
      border-radius: 0;
      background: none;
    }

    .thumb,
    .thumb.blank {
      display: grid;
      place-items: center;
      order: 0;
      width: 90px;
      margin: 0;
      aspect-ratio: 1;
      border-radius: 14px;
      color: var(--sx-ink-3);
    }

    .thumb svg {
      width: 30px;
      height: 30px;
      opacity: 0.5;
    }

    .row-text {
      display: block;
      min-width: 0;
    }

    .row-link {
      position: absolute;
      inset: 0;
    }

    .card :global(.row-more) {
      position: relative;
      z-index: 1;
    }

    .row-text h3 {
      margin: 0;
      overflow: hidden;
      color: #fff;
      font-size: 20px;
      font-weight: var(--sx-w-body);
      line-height: 1.2;
      text-overflow: ellipsis;
      text-transform: lowercase;
      white-space: nowrap;
    }

    .row-text p {
      margin: 6px 0 0;
      overflow: hidden;
      color: var(--sx-ink-3);
      font-size: 14px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .card :global(.row-more) {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 1px solid rgb(255 255 255 / 0.2);
      border-radius: 999px;
      background: none;
      color: #fff;
      cursor: pointer;
    }

    .top,
    .meta {
      display: none;
    }
  }
</style>
