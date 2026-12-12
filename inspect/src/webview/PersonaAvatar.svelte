<script lang="ts">
  import { animalBook } from './animal-book.svelte';
  import { Idle, SPRITE_GRID, characterOf } from './pixel-animals';

  type Props = { seed: string; size?: number; label?: string; idle?: Idle; index?: number };

  let { seed, size = 22, label = '', idle = Idle.Off, index }: Props = $props();

  const BOB_PX = 1;
  const SPRITE_SHARE = 0.74;
  const VIEW = SPRITE_GRID / SPRITE_SHARE;
  const PAD = (VIEW - SPRITE_GRID) / 2;

  const character = $derived(characterOf(seed, index ?? animalBook.indexOf(seed)));
</script>

<svg class="persona-avatar" class:idle={idle === Idle.On} class:hover={idle === Idle.Hover} width={size} height={size} viewBox={`${-PAD} ${-PAD} ${VIEW} ${VIEW}`} role={label ? 'img' : 'presentation'} aria-label={label || undefined} data-testid="persona-avatar" data-animal={character.animal} style:--bob="{BOB_PX / (size / VIEW)}px" shape-rendering="crispEdges">
  <g class="bob">
    {#each character.frames as pixels, k (k)}
      <g class="frame" style:--k={k}>{#each pixels as pixel (`${pixel.x}:${pixel.y}`)}<rect x={pixel.x} y={pixel.y} width="1" height="1" fill={pixel.fill} />{/each}</g>
    {/each}
  </g>
</svg>

<style>
  .persona-avatar {
    flex: none;
    display: block;
    overflow: hidden;
    border-radius: 50%;
    background: var(--ui-input);
    box-shadow: inset 0 0 0 1px var(--ui-divider);
  }

  .frame {
    visibility: hidden;
  }

  .frame:first-child {
    visibility: visible;
  }

  .idle .frame,
  .hover:hover .frame {
    animation: cycle 3.2s steps(1, end) infinite;
    animation-delay: calc(var(--k) * 0.4s - 3.2s);
  }

  .idle .bob,
  .hover:hover .bob {
    animation: bob 1.6s steps(1, end) infinite;
  }

  @keyframes cycle {
    0% {
      visibility: visible;
    }
    12.5% {
      visibility: hidden;
    }
    100% {
      visibility: hidden;
    }
  }

  @keyframes bob {
    0% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(var(--bob));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .idle .frame,
    .hover:hover .frame,
    .idle .bob,
    .hover:hover .bob {
      animation: none;
    }
  }
</style>
