<script lang="ts">
  import { animalBook } from './animal-book.svelte';
  import { pointer } from './pointer-look.svelte';
  import { Idle, Pose, SPRITE_GRID, homeIndexOf, nameOf, poseOf, poseToward } from './pixel-animals';

  type Props = { seed: string; size?: number; label?: string; idle?: Idle; index?: number };

  let { seed, size = 22, label = '', idle = Idle.Off, index }: Props = $props();

  const SPRITE_SHARE = 0.74;
  const VIEW = SPRITE_GRID / SPRITE_SHARE;
  const PAD = (VIEW - SPRITE_GRID) / 2;
  const LOOP: Pose[] = [Pose.Front, Pose.Right, Pose.DownRight, Pose.Front, Pose.Left, Pose.UpLeft];
  const HOLD_MS = [600, 450, 550, 500, 600, 450];
  const BLINK_EVERY_MS = 3400;
  const BLINK_MS = 140;
  const FOLLOW_RANGE_PX = 260;
  const DEAD_ZONE_PX = 10;
  const AXIS_SHARE = 0.38;

  let element = $state<SVGSVGElement | null>(null);
  let hovered = $state(false);
  let step = $state(0);
  let blinking = $state(false);
  let reduced = $state(false);

  const slot = $derived(index ?? animalBook.indexOf(seed) ?? homeIndexOf(seed));
  const active = $derived(!reduced && (idle === Idle.On || (idle === Idle.Hover && hovered)));

  const looked = $derived.by(() => {
    if (!active || !element || Date.now() - pointer.at > pointer.seenFor) {
      return null;
    }
    const box = element.getBoundingClientRect();
    const vx = pointer.x - (box.left + box.width / 2);
    const vy = pointer.y - (box.top + box.height / 2);
    if (Math.hypot(vx, vy) > FOLLOW_RANGE_PX) {
      return null;
    }
    const total = Math.abs(vx) + Math.abs(vy) || 1;
    const dx = Math.abs(vx) > DEAD_ZONE_PX && Math.abs(vx) / total > AXIS_SHARE ? Math.sign(vx) : 0;
    const dy = Math.abs(vy) > DEAD_ZONE_PX && Math.abs(vy) / total > AXIS_SHARE ? Math.sign(vy) : 0;

    return poseToward(dx, dy);
  });

  const pose = $derived(!active ? Pose.Front : (looked ?? LOOP[step % LOOP.length]));
  const pixels = $derived(poseOf(slot, pose, blinking && active));

  $effect(() => {
    reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  $effect(() => {
    if (!active) {
      step = 0;
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const advance = () => {
      step = (step + 1) % LOOP.length;
      timer = setTimeout(advance, HOLD_MS[step % HOLD_MS.length]);
    };
    timer = setTimeout(advance, HOLD_MS[0]);

    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (!active) {
      blinking = false;
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const blink = () => {
      blinking = true;
      timer = setTimeout(() => {
        blinking = false;
        timer = setTimeout(blink, BLINK_EVERY_MS);
      }, BLINK_MS);
    };
    timer = setTimeout(blink, BLINK_EVERY_MS);

    return () => clearTimeout(timer);
  });
</script>

<svg bind:this={element} class="persona-avatar" width={size} height={size} viewBox={`${-PAD} ${-PAD} ${VIEW} ${VIEW}`} role={label ? 'img' : 'presentation'} aria-label={label || undefined} data-testid="persona-avatar" data-animal={nameOf(slot)} data-pose={pose} onpointerenter={() => (hovered = true)} onpointerleave={() => (hovered = false)} shape-rendering="crispEdges">
  {#each pixels as pixel (`${pixel.x}:${pixel.y}`)}<rect x={pixel.x} y={pixel.y} width="1" height="1" fill={pixel.fill} />{/each}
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
</style>
