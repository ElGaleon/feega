<script lang="ts">
  import ClipboardList from '@lucide/svelte/icons/clipboard-list';
  import CanvasShell from './CanvasShell.svelte';
  import type { Bounds } from './canvas-layout';
  import type { Placed } from './canvas-live';
  import { BOARD_MESSAGE, BoardEvent, boardPage } from './board-page';
  import { GRIPS, Grip, dragged, type Resize } from './board-drag';
  import { boardFile, type Board, type BoardItem } from './boards-mock';
  import { pickOnBoard } from './boards-state.svelte';
  import type { Pick } from '../messages';
  import { untrack } from 'svelte';

  type Props = { board: Board; focus: string | null };

  let { board, focus }: Props = $props();

  const FOCUS_PAD = 220;
  const REM = 16;
  const NO_FRAMES: Placed[] = [];
  const PRIMARY_BUTTON = 0;
  const GRIP_AT: Record<Resize, [number, number]> = {
    [Grip.N]: [50, 0],
    [Grip.NE]: [100, 0],
    [Grip.E]: [100, 50],
    [Grip.SE]: [100, 100],
    [Grip.S]: [50, 100],
    [Grip.SW]: [0, 100],
    [Grip.W]: [0, 50],
    [Grip.NW]: [0, 0]
  };

  const whole = $derived<Bounds>({ x: -40, y: -60, width: board.width + 80, height: board.height + 140 });
  const focused = $derived(board.items.find((one) => one.id === focus) ?? null);
  const start = $derived<Bounds>(focused ? { x: focused.x - FOCUS_PAD, y: focused.y - FOCUS_PAD, width: focused.w + 2 * FOCUS_PAD, height: focused.h + 2 * FOCUS_PAD } : whole);
  const page = boardPage(untrack(() => board));
  let frame = $state<HTMLIFrameElement | null>(null);
  let layer = $state<HTMLDivElement | null>(null);
  let selected = $state<string | null>(null);
  let editing = $state(false);

  const pickOf = (raw: Record<string, any>, viewport: number): Pick => {
    const line = raw.line as number;
    const source = { file: raw.file ?? boardFile(board), line, col: 1 };

    return {
      source,
      component: { ...source, col: 1 },
      tag: raw.tag,
      rect: raw.rect,
      styles: raw.styles,
      classes: raw.classes,
      rem: REM,
      viewport,
      ownText: raw.ownText,
      inlineText: raw.ownText,
      elements: 1,
      name: raw.name,
      parentWidth: raw.parentWidth,
      instances: 1,
      instanceIndex: 0,
      usage: { index: 0, count: 1 },
      classCount: 0,
      ancestors: raw.component ? [{ source, name: raw.component }] : []
    };
  };

  const HEARD: Partial<Record<BoardEvent, (data: Record<string, any>) => void>> = {
    [BoardEvent.Pick]: (data) => pickOnBoard(data.pick ? pickOf(data.pick, board.width) : null),
    [BoardEvent.Edited]: () => (editing = false)
  };

  function heard(event: MessageEvent) {
    const data = event.data;
    if (event.source !== frame?.contentWindow || data?.source !== BOARD_MESSAGE) {
      return;
    }
    HEARD[data.event as BoardEvent]?.(data);
  }

  const post = (payload: Record<string, unknown>) => frame?.contentWindow?.postMessage({ source: BOARD_MESSAGE, ...payload }, '*');

  function select(id: string | null) {
    selected = id;
    post({ event: BoardEvent.Select, id });
    if (id === null) {
      pickOnBoard(null);
    }
  }

  const scaleOf = (): number => Number(layer?.closest<HTMLElement>('[data-scale]')?.dataset.scale ?? 1);

  function grab(item: BoardItem, grip: Grip, e: PointerEvent) {
    if (e.button !== PRIMARY_BUTTON) {
      return;
    }

    e.stopPropagation();
    if (selected !== item.id) {
      select(item.id);
    }

    const target = e.currentTarget as HTMLElement;
    const from = { x: e.clientX, y: e.clientY, box: { x: item.x, y: item.y, w: item.w, h: item.h }, scale: scaleOf() };
    const move = (ev: PointerEvent) => {
      Object.assign(item, dragged(from.box, grip, (ev.clientX - from.x) / from.scale, (ev.clientY - from.y) / from.scale));
      post({ event: BoardEvent.Place, id: item.id, x: item.x, y: item.y, w: item.w, h: item.h });
    };
    const end = () => {
      post({ event: BoardEvent.Select, id: item.id });
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', end);
    };

    target.setPointerCapture(e.pointerId);
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  }

  function editAt(e: MouseEvent) {
    const box = layer!.getBoundingClientRect();
    const scale = scaleOf();
    editing = true;
    post({ event: BoardEvent.EditAt, x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale });
  }
</script>

<svelte:window onmessage={heard} />

<CanvasShell
  frames={NO_FRAMES}
  bounds={whole}
  startBounds={start}
  label={`Board ${board.title}`}
  testid="board-canvas"
  frameLabel={() => ''}
  hitOf={() => ({ enabled: false, title: '', label: '' })}
  onopen={() => undefined}
  onclose={() => select(null)}
>
  {#snippet card()}{/snippet}
  {#snippet world()}
    <span class="name" style={`left:0;top:-44px`}>{board.title}<em>{boardFile(board)}</em></span>
    <iframe bind:this={frame} class="page" class:editing title={board.title} srcdoc={page} data-testid="board-page" style={`width:${board.width}px;height:${board.height}px`} onload={() => focus && select(focus)}></iframe>
    {#if !editing}
      <div bind:this={layer} class="hit" role="presentation" data-testid="board-layer" style={`width:${board.width}px;height:${board.height}px`} onclick={(e) => e.target === e.currentTarget && select(null)}>
        {#each board.items as item (item.id)}
          <div class="box" class:on={selected === item.id} role="button" tabindex="-1" aria-label={`${item.component} ${item.id}`} data-testid="board-box" data-item={item.id} style={`left:${item.x}px;top:${item.y}px;width:${item.w}px;height:${item.h}px`} onpointerdown={(e) => grab(item, Grip.Move, e)} ondblclick={editAt}>
            {#if selected === item.id}
              {#each GRIPS as grip (grip)}
                <span class="grip" role="slider" aria-label={`Resize ${grip}`} aria-valuenow={item.w} tabindex="-1" data-grip={grip} style={`left:${GRIP_AT[grip][0]}%;top:${GRIP_AT[grip][1]}%;cursor:${grip}-resize`} onpointerdown={(e) => grab(item, grip, e)}></span>
              {/each}
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  {/snippet}
  {#snippet hud()}
    {#if board.items.length === 0}
      <div class="empty" data-testid="board-empty"><ClipboardList size={20} strokeWidth={1.5} /><b>{board.title}</b><span>Agents place notes, images and docs here.</span></div>
    {/if}
  {/snippet}
</CanvasShell>

<style>
  .page {
    position: absolute;
    left: 0;
    top: 0;
    border: 0;
    border-radius: 12px;
    background: #18181b;
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--ui-text) 8%, transparent),
      0 4px 18px color-mix(in srgb, #000 12%, transparent);
  }

  .page:not(.editing) {
    pointer-events: none;
  }

  .hit {
    position: absolute;
    left: 0;
    top: 0;
  }

  .box {
    position: absolute;
    outline-offset: 0;
  }

  .box:hover {
    outline: calc(1px / var(--zoom)) solid #ff6a1a;
  }

  .box.on {
    outline: calc(2px / var(--zoom)) solid #ff6a1a;
  }

  .grip {
    position: absolute;
    width: calc(10px / var(--zoom));
    height: calc(10px / var(--zoom));
    border: calc(1.5px / var(--zoom)) solid #ff6a1a;
    border-radius: calc(2px / var(--zoom));
    background: #fff;
    transform: translate(-50%, -50%);
  }

  .name {
    position: absolute;
    display: flex;
    align-items: baseline;
    gap: 12px;
    color: var(--ui-text-2);
    font-size: 24px;
    white-space: nowrap;
  }

  .name em {
    color: var(--ui-text-3, var(--ui-text-2));
    font-size: 18px;
    font-style: normal;
  }

  .empty {
    position: absolute;
    top: 50%;
    left: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    color: var(--ui-text-2);
    font-size: var(--ui-text-sm);
    transform: translate(-50%, -50%);
  }

  .empty b {
    color: var(--ui-text);
    font-weight: 600;
  }
</style>
