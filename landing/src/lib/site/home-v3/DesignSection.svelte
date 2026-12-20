<script lang="ts">
  import Scene from './Scene.svelte';
  import Layer from './Layer.svelte';
  import Caption from './Caption.svelte';
  import { VISUAL_EDITOR_PATH } from '../visual-editor';

  const SHOTS = [
    { src: '/img/editor/selected.webp', alt: 'The Feega editor with a page heading selected' },
    { src: '/img/editor/tablet.webp', alt: 'The same app at tablet width in the Feega editor' },
    { src: '/img/editor/changes.webp', alt: 'The Changes tab of the Feega editor after one edit' }
  ];

  const LINES = ['click anything.', 'see every device.', 'see every change.'];
</script>

<Scene id="design" word="design" tone="blue">
  {#each SHOTS as shot, i (shot.src)}
    <Layer index={i} count={SHOTS.length}>
      <img class="shot" src={shot.src} alt={shot.alt} width="2880" height="1800" loading="lazy" decoding="async" />
    </Layer>
  {/each}
  <Caption lines={LINES} />
  <a class="more" href={VISUAL_EDITOR_PATH}>see the visual editor →</a>
</Scene>

<style>
  .shot {
    width: min(94vw, 118svh);
    height: auto;
    margin-top: -8svh;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 40px 120px rgba(47, 107, 255, 0.25);
    transform: scale(calc(0.84 + var(--p) * 0.16));
  }

  .more {
    position: absolute;
    top: 88px;
    right: 20px;
    color: #2f6bff;
    font-size: 16px;
  }

  @media (max-width: 899px) {
    .shot {
      width: 230vw;
      max-width: none;
      transform: translateX(calc((0.5 - var(--p)) * 110vw)) scale(calc(0.9 + var(--p) * 0.1));
    }
  }
</style>
