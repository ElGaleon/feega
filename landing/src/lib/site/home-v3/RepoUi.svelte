<script lang="ts">
  import { LOGOS } from '../surface/logos';
  import { GITHUB_URL } from '../links';
  import { starCta } from '../install';
  import { eventAttrs } from '../analytics/attrs';
  import Backdrop from './Backdrop.svelte';
  import { Scene } from '../home/dither';
  import Icon from './Icon.svelte';
</script>

<div class="repo">
  <div class="banner" aria-hidden="true"><Backdrop scene={Scene.Terminal} /></div>
  <div class="body">
    <div class="top">
      <span class="gh">{@html LOGOS.GitHub}</span>
      <div class="name">
        <span class="owner">andreabuttarelli /</span>
        <a href={GITHUB_URL} {...eventAttrs('github_click', { place: 'bento_open_source' })}>feega</a>
        <span class="public">public</span>
      </div>
    </div>

    <p>runs locally on your machine, or self-host it on your own infra. zero vendor lock-in.</p>

    <div class="tags">
      <span>local-first</span>
      <span>self-hostable</span>
      <span>Apache-2.0</span>
    </div>

    <div class="foot">
      <span class="license">100% open source</span>
      <a class="star" href={starCta.href} {...eventAttrs('github_click', { place: 'bento_open_source_star' })}><Icon name="star" size={14} />star</a>
    </div>
  </div>
</div>

<style>
  .repo {
    display: grid;
    grid-template-rows: 52px 1fr;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    background: #141417;
    color: #e6edf3;
    font-family: var(--sx-font);
  }

  .banner {
    position: relative;
    overflow: hidden;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .body {
    display: grid;
    align-content: space-between;
    gap: 16px;
    padding: 18px 20px 20px;
  }

  .top {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .gh {
    display: inline-flex;
    width: 22px;
    height: 22px;
    color: rgba(255, 255, 255, 0.65);
  }

  .gh :global(svg) {
    width: 22px;
    height: 22px;
  }

  .name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 16px;
    letter-spacing: -0.02em;
  }

  .owner {
    color: rgba(255, 255, 255, 0.54);
  }

  .name a {
    color: #5b8dff;
    font-weight: 600;
  }

  .name a:hover {
    text-decoration: underline;
  }

  .public {
    padding: 2px 8px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 999px;
    color: rgba(255, 255, 255, 0.58);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
  }

  p {
    margin: 0;
    color: rgba(255, 255, 255, 0.76);
    font-size: 14.5px;
    line-height: 1.45;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tags span {
    padding: 3px 9px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    font-family: 'Fragment Mono', ui-monospace, monospace;
    font-size: 10.5px;
    color: rgba(255, 255, 255, 0.74);
  }

  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }

  .license {
    font-family: 'Fragment Mono', ui-monospace, monospace;
    color: rgba(255, 255, 255, 0.48);
    font-size: 11.5px;
  }

  .star {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.07);
    color: #fff;
    font-size: 13px;
    font-weight: 500;
    transition: border-color 0.15s ease, background 0.15s ease;
  }

  .star:hover {
    border-color: rgba(255, 255, 255, 0.36);
    background: rgba(255, 255, 255, 0.12);
  }
</style>
