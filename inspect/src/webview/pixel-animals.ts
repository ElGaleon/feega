import { QUICK_ASK_SLUG } from '../agents/agent-def';

export const SPRITE_GRID = 14;
const EYE_COLOUR = '#ffffff';
const FILLED = '#';
const BLANK_ROW = '..............';
const EYE_HEIGHT = 3;
const EYE_ROW_SHARE = 0.35;
const EYE_LEFT = 4;
const EYE_RIGHT = 8;
const EYE_WIDTH = 2;
const NEAR_STEP = 1;
const FAR_STEP = 2;
const FAR_TRIM_MIN = 3;

export enum Idle {
  Off = 'off',
  On = 'on',
  Hover = 'hover'
}

export enum Pose {
  Front = 'front',
  Up = 'up',
  Down = 'down',
  Left = 'left',
  Right = 'right',
  UpLeft = 'up-left',
  UpRight = 'up-right',
  DownLeft = 'down-left',
  DownRight = 'down-right'
}

export const LOOKS: Record<Pose, { dx: number; dy: number }> = {
  [Pose.Front]: { dx: 0, dy: 0 },
  [Pose.Up]: { dx: 0, dy: -1 },
  [Pose.Down]: { dx: 0, dy: 1 },
  [Pose.Left]: { dx: -1, dy: 0 },
  [Pose.Right]: { dx: 1, dy: 0 },
  [Pose.UpLeft]: { dx: -1, dy: -1 },
  [Pose.UpRight]: { dx: 1, dy: -1 },
  [Pose.DownLeft]: { dx: -1, dy: 1 },
  [Pose.DownRight]: { dx: 1, dy: 1 }
};

export const poseToward = (dx: number, dy: number): Pose => Object.values(Pose).find((pose) => LOOKS[pose].dx === dx && LOOKS[pose].dy === dy) ?? Pose.Front;

enum Nub {
  None = 'none',
  Antenna = 'antenna',
  Twin = 'twin',
  Side = 'side'
}

enum Shape {
  Sphere = 'sphere',
  Square = 'square',
  Tall = 'tall',
  Wide = 'wide',
  Triangle = 'triangle',
  Capsule = 'capsule',
  Hexagon = 'hexagon',
  Diamond = 'diamond',
  Pill = 'pill',
  Shield = 'shield',
  Dome = 'dome',
  Octagon = 'octagon'
}

const BODIES: Record<Shape, string[]> = {
  sphere: ['....######....', '..##########..', '.############.', '.############.', '.############.', '.############.', '.############.', '.############.', '..##########..', '....######....'],
  square: Array.from({ length: 10 }, () => '..##########..'),
  tall: Array.from({ length: 11 }, () => '...########...'),
  wide: Array.from({ length: 8 }, () => '##############'),
  triangle: ['......##......', '.....####.....', '....######....', '...########...', '..##########..', '.############.', '.############.', '##############', '##############'],
  capsule: ['....######....', '...########...', '...########...', '...########...', '...########...', '...########...', '...########...', '...########...', '...########...', '....######....'],
  hexagon: ['....######....', '...########...', '..##########..', '.############.', '##############', '##############', '.############.', '..##########..', '...########...', '....######....'],
  diamond: ['......##......', '.....####.....', '....######....', '...########...', '..##########..', '..##########..', '...########...', '....######....', '.....####.....', '......##......'],
  pill: ['..##########..', '.############.', '##############', '##############', '##############', '.############.', '..##########..'],
  shield: ['.############.', '.############.', '.############.', '.############.', '.############.', '..##########..', '...########...', '....######....', '.....####.....'],
  dome: ['....######....', '..##########..', '.############.', '##############', '##############', '##############', '##############'],
  octagon: ['...########...', '..##########..', '.############.', '##############', '##############', '##############', '##############', '.############.', '..##########..', '...########...']
};

const NUB_ROWS: Record<Nub, string[]> = { none: [], antenna: ['......##......', '......##......'], twin: ['..#........#..', '..#........#..'], side: [] };

type Bot = { name: string; agent?: string; shape: Shape; body: string; nub: Nub };

const bot = (name: string, shape: Shape, body: string, nub: Nub, agent?: string): Bot => ({ name, agent, shape, body, nub });

export const SPRITES: Bot[] = [
  bot('sphere', Shape.Sphere, '#ff5100', Nub.Antenna),
  bot('square', Shape.Square, '#004dff', Nub.None),
  bot('tall', Shape.Tall, '#8a8780', Nub.Twin),
  bot('wide', Shape.Wide, '#ff8a3d', Nub.None),
  bot('triangle', Shape.Triangle, '#4d8dff', Nub.None),
  bot('capsule', Shape.Capsule, '#5a5853', Nub.Antenna),
  bot('hexagon', Shape.Hexagon, '#0a3fc4', Nub.Side),
  bot('diamond', Shape.Diamond, '#e8651c', Nub.None),
  bot('pill', Shape.Pill, '#6f6d68', Nub.Side),
  bot('shield', Shape.Shield, '#2a62ff', Nub.Twin),
  bot('dome', Shape.Dome, '#ffa05c', Nub.None),
  bot('octagon', Shape.Octagon, '#c2410c', Nub.Antenna),
  bot('scout', Shape.Sphere, '#0a3fc4', Nub.Twin, 'ux-reviewer'),
  bot('polish', Shape.Square, '#ff8a3d', Nub.Antenna, QUICK_ASK_SLUG),
  bot('scribe', Shape.Capsule, '#8a8780', Nub.Side, 'copy-editor'),
  bot('runner', Shape.Hexagon, '#ff5100', Nub.None, 'flow-tester')
];

export const ANIMAL_COUNT = SPRITES.filter((one) => !one.agent).length;
const AGENTS = SPRITES.filter((one) => one.agent);
const SEED_RADIX = 36;
const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const SEED_LENGTH = 6;
const MAX_REROLLS = 32;

export type Pixel = { x: number; y: number; fill: string };

function hashOf(seed: string): number {
  let hash = FNV_OFFSET;
  for (const char of seed) {
    hash = Math.imul(hash ^ char.charCodeAt(0), FNV_PRIME) >>> 0;
  }

  return hash;
}

const homeOf = (seed: string): number => hashOf(seed) % ANIMAL_COUNT;

export function assignAnimals(seeds: string[]): number[] {
  const taken = new Set<number>();

  return seeds.map((seed) => {
    let index = homeOf(seed);
    while (taken.has(index) && taken.size < ANIMAL_COUNT) {
      index = (index + 1) % ANIMAL_COUNT;
    }
    taken.add(index);

    return index;
  });
}

export function emblemOf(seed: string): number {
  const named = SPRITES.findIndex((one) => one.agent === seed);

  return named >= 0 ? named : ANIMAL_COUNT + (hashOf(seed) % AGENTS.length);
}

export function nextSeed(seeds: string[], at: number): string {
  const now = assignAnimals(seeds)[at];
  let seed = '';
  for (let tries = 0; tries < MAX_REROLLS; tries++) {
    seed = Math.random().toString(SEED_RADIX).slice(2, 2 + SEED_LENGTH);
    if (assignAnimals(seeds.map((one, index) => (index === at ? seed : one)))[at] !== now) {
      return seed;
    }
  }

  return seed;
}

type Head = { top: number; rows: string[]; eyeTop: number };

function headOf(one: Bot): Head {
  const body = BODIES[one.shape];
  const nubs = NUB_ROWS[one.nub];
  const rows = [...nubs, ...body];
  const top = Math.floor((SPRITE_GRID - rows.length) / 2);
  const eyeTop = top + nubs.length + Math.round((body.length - EYE_HEIGHT) * EYE_ROW_SHARE) + 1;
  if (one.nub === Nub.Side) {
    const at = eyeTop - top;
    for (let i = at; i < at + EYE_HEIGHT - 1; i++) {
      const row = rows[i];
      const first = row.indexOf(FILLED);
      const last = row.lastIndexOf(FILLED);
      const chars = [...row];
      if (first > 0) {
        chars[first - 1] = FILLED;
      }
      if (last < SPRITE_GRID - 1) {
        chars[last + 1] = FILLED;
      }
      rows[i] = chars.join('');
    }
  }

  return { top, rows, eyeTop };
}

function turnedRows(head: Head, dx: number, dy: number): { top: number; rows: string[] } {
  let { top, rows } = head;
  if (dy > 0) {
    rows = rows.slice(1);
    top += 2;
  }
  if (dy < 0) {
    rows = rows.slice(0, -1);
    top -= 1;
  }
  const sideways = rows.map((row) => {
    if (dx === 0) {
      return row;
    }
    const chars = [...row];
    const moved = dx > 0 ? ['.', ...chars.slice(0, -1)] : [...chars.slice(1), '.'];
    const count = moved.filter((cell) => cell === FILLED).length;
    if (count > FAR_TRIM_MIN) {
      const far = dx > 0 ? moved.indexOf(FILLED) : moved.lastIndexOf(FILLED);
      moved[far] = '.';
    }

    return moved.join('');
  });

  return { top, rows: sideways };
}

function eyesOf(head: Head, dx: number, dy: number, blink: boolean): { x: number; y: number }[] {
  const along = dy === 0 ? FAR_STEP : NEAR_STEP;
  const shiftX = dx * (dx !== 0 && dy === 0 ? along : NEAR_STEP);
  const tall = dy === 0 ? EYE_HEIGHT : EYE_HEIGHT - 1;
  const height = blink ? 1 : tall;
  const rowOffset = blink ? Math.floor((tall - 1) / 2) : 0;
  const pixels: { x: number; y: number }[] = [];
  for (const [left, side] of [[EYE_LEFT, -1], [EYE_RIGHT, 1]] as const) {
    const farEye = dx !== 0 && side === -dx;
    for (let w = 0; w < EYE_WIDTH; w++) {
      if (farEye && w === (dx > 0 ? 0 : EYE_WIDTH - 1)) {
        continue;
      }
      for (let h = 0; h < height; h++) {
        pixels.push({ x: left + w + shiftX, y: head.eyeTop + dy + rowOffset + h });
      }
    }
  }

  return pixels;
}

const cache = new Map<string, Pixel[]>();

export function poseOf(index: number, pose: Pose, blink: boolean): Pixel[] {
  const key = `${index}:${pose}:${blink}`;
  const held = cache.get(key);
  if (held) {
    return held;
  }
  const one = SPRITES[index];
  const { dx, dy } = LOOKS[pose];
  const head = headOf(one);
  const turned = turnedRows(head, dx, dy);
  const pixels = new Map<string, Pixel>();
  turned.rows.forEach((row, at) => {
    [...row].forEach((cell, x) => {
      if (cell === FILLED) {
        pixels.set(`${x}:${turned.top + at}`, { x, y: turned.top + at, fill: one.body });
      }
    });
  });
  for (const eye of eyesOf(head, dx, dy, blink)) {
    const key2 = `${eye.x}:${eye.y}`;
    if (pixels.has(key2)) {
      pixels.set(key2, { ...eye, fill: EYE_COLOUR });
    }
  }
  const drawn = [...pixels.values()];
  cache.set(key, drawn);

  return drawn;
}

export const nameOf = (index: number): string => SPRITES[index].name;

export const homeIndexOf = homeOf;
