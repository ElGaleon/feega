import { QUICK_ASK_SLUG } from '../agents/agent-def';

export const SPRITE_GRID = 14;
export const FRAME_COUNT = 8;
const CENTRE = SPRITE_GRID / 2;
const HEAD_TOP = 3;
const TURN_RAD = 0.45;
const BLINK_FRAME = 4;
const MIN_FACING = 0.25;
const EYE_WIDTH = 2;
const EYE_HEIGHT = 3;
const EYE_ROW_SHARE = 0.32;
const EYE_GAP_PX = 1;
const STRIP_SHARE = 0.84;
const STRIP_WIDTH = 2;
const DARK_ON_LIGHT = 0.62;
const INK = '#1c1c1e';
const WHITE = '#f0eee9';
const ACCENT = '#ff5100';
const FILLED = '#';

export enum Idle {
  Off = 'off',
  On = 'on',
  Hover = 'hover'
}

enum Detail {
  None = 'none',
  Antenna = 'antenna',
  Twin = 'twin',
  Bolt = 'bolt',
  Visor = 'visor',
  Dot = 'dot'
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

const SPHERE = ['....######....', '..##########..', '.############.', '.############.', '.############.', '.############.', '.############.', '.############.', '..##########..', '....######....'];
const SQUARE = Array.from({ length: 10 }, () => '..##########..');
const TALL = Array.from({ length: 11 }, () => '...########...');
const WIDE = Array.from({ length: 8 }, () => '##############');
const TRIANGLE = ['......##......', '.....####.....', '....######....', '...########...', '..##########..', '.############.', '.############.', '##############', '##############'];
const CAPSULE = ['....######....', '...########...', '...########...', '...########...', '...########...', '...########...', '...########...', '...########...', '...########...', '....######....'];
const HEXAGON = ['....######....', '...########...', '..##########..', '.############.', '##############', '##############', '.############.', '..##########..', '...########...', '....######....'];
const DIAMOND = ['......##......', '.....####.....', '....######....', '...########...', '..##########..', '..##########..', '...########...', '....######....', '.....####.....', '......##......'];
const PILL = ['..##########..', '.############.', '##############', '##############', '##############', '.############.', '..##########..'];
const SHIELD = ['.############.', '.############.', '.############.', '.############.', '.############.', '..##########..', '...########...', '....######....', '.....####.....'];
const DOME = ['....######....', '..##########..', '.############.', '##############', '##############', '##############', '##############'];
const OCTAGON = ['...########...', '..##########..', '.############.', '##############', '##############', '##############', '##############', '.############.', '..##########..', '...########...'];

const MASKS: Record<Shape, string[]> = { sphere: SPHERE, square: SQUARE, tall: TALL, wide: WIDE, triangle: TRIANGLE, capsule: CAPSULE, hexagon: HEXAGON, diamond: DIAMOND, pill: PILL, shield: SHIELD, dome: DOME, octagon: OCTAGON };

type Bot = { name: string; agent?: string; shape: Shape; body: string; detail: Detail };

const bot = (name: string, shape: Shape, body: string, detail: Detail, agent?: string): Bot => ({ name, agent, shape, body, detail });

export const SPRITES: Bot[] = [
  bot('sphere', Shape.Sphere, '#ff5100', Detail.Antenna),
  bot('square', Shape.Square, '#004dff', Detail.Visor),
  bot('tall', Shape.Tall, '#8a8780', Detail.Twin),
  bot('wide', Shape.Wide, '#ff8a3d', Detail.Bolt),
  bot('triangle', Shape.Triangle, '#4d8dff', Detail.Dot),
  bot('capsule', Shape.Capsule, '#cfccc5', Detail.Antenna),
  bot('hexagon', Shape.Hexagon, '#0a3fc4', Detail.Bolt),
  bot('diamond', Shape.Diamond, '#ffb27a', Detail.Visor),
  bot('pill', Shape.Pill, '#5a5853', Detail.Antenna),
  bot('shield', Shape.Shield, '#2a62ff', Detail.Twin),
  bot('dome', Shape.Dome, '#9bbcff', Detail.Dot),
  bot('octagon', Shape.Octagon, '#e8651c', Detail.Bolt),
  bot('scout', Shape.Sphere, '#004dff', Detail.Twin, 'ux-reviewer'),
  bot('polish', Shape.Square, '#ff8a3d', Detail.Antenna, QUICK_ASK_SLUG),
  bot('scribe', Shape.Capsule, '#a8a59e', Detail.Bolt, 'copy-editor'),
  bot('runner', Shape.Hexagon, '#ff5100', Detail.Visor, 'flow-tester')
];

export const ANIMAL_COUNT = SPRITES.filter((one) => !one.agent).length;
const AGENTS = SPRITES.filter((one) => one.agent);
const SEED_RADIX = 36;
const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const SEED_LENGTH = 6;
const MAX_REROLLS = 32;

export type Pixel = { x: number; y: number; fill: string };

export type Character = { animal: string; frames: Pixel[][] };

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

function darker(hex: string, share: number): string {
  const channel = (at: number) =>
    Math.round(parseInt(hex.slice(at, at + 2), 16) * share)
      .toString(16)
      .padStart(2, '0');

  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

function brightnessOf(hex: string): number {
  return (parseInt(hex.slice(1, 3), 16) * 0.299 + parseInt(hex.slice(3, 5), 16) * 0.587 + parseInt(hex.slice(5, 7), 16) * 0.114) / 255;
}

type Mark = { dx: number; row: number; fill: string; eye: boolean };

function marksOf(one: Bot, mask: string[], top: number): Mark[] {
  const eyeInk = brightnessOf(one.body) > DARK_ON_LIGHT ? INK : WHITE;
  const eyeTop = top + Math.round((mask.length - EYE_HEIGHT) * EYE_ROW_SHARE) + 1;
  const marks: Mark[] = [];
  for (const side of [-1, 1]) {
    for (let w = 0; w < EYE_WIDTH; w++) {
      for (let h = 0; h < EYE_HEIGHT; h++) {
        marks.push({ dx: side * (EYE_GAP_PX + w + 0.5), row: eyeTop + h, fill: eyeInk, eye: true });
      }
    }
  }
  if (one.detail === Detail.Antenna) {
    marks.push({ dx: -0.5, row: top - 1, fill: darker(one.body, 0.7), eye: false }, { dx: -0.5, row: top - 2, fill: ACCENT, eye: false });
  }
  if (one.detail === Detail.Twin) {
    for (const dx of [-2.5, 2.5]) {
      marks.push({ dx, row: top - 1, fill: darker(one.body, 0.7), eye: false }, { dx, row: top - 2, fill: ACCENT, eye: false });
    }
  }
  if (one.detail === Detail.Bolt) {
    marks.push({ dx: 1.5, row: top + 1, fill: ACCENT, eye: false }, { dx: 0.5, row: top + 2, fill: ACCENT, eye: false });
  }
  if (one.detail === Detail.Dot) {
    marks.push({ dx: -0.5, row: top + 1, fill: ACCENT, eye: false });
  }
  if (one.detail === Detail.Visor) {
    for (let dx = -5.5; dx <= 5.5; dx++) {
      for (let h = 0; h < EYE_HEIGHT; h++) {
        marks.push({ dx, row: eyeTop + h, fill: darker(one.body, 0.8), eye: false });
      }
    }
  }

  return marks;
}

function bodyOf(one: Bot, mask: string[], top: number): Pixel[] {
  const strip = darker(one.body, STRIP_SHARE);
  const pixels: Pixel[] = [];
  mask.forEach((row, at) => {
    const last = row.lastIndexOf(FILLED);
    for (let x = row.indexOf(FILLED); x <= last; x++) {
      pixels.push({ x, y: top + at, fill: x > last - STRIP_WIDTH ? strip : one.body });
    }
  });

  return pixels;
}

function frameOf(one: Bot, mask: string[], top: number, marks: Mark[], turn: number, blink: boolean): Pixel[] {
  const body = bodyOf(one, mask, top);
  const inside = new Set(body.map((p) => `${p.x}:${p.y}`));
  const halfWidth = mask[Math.floor(mask.length / 2)].lastIndexOf(FILLED) - mask[Math.floor(mask.length / 2)].indexOf(FILLED) + 1;
  const reach = halfWidth / 2;
  const eyeRows = marks.filter((m) => m.eye).map((m) => m.row);
  const middle = Math.min(...eyeRows) + 1;
  const placed = new Map<string, { facing: number; pixel: Pixel }>();
  for (const mark of marks) {
    if (mark.eye && blink && mark.row !== middle) {
      continue;
    }
    const across = Math.max(-0.98, Math.min(0.98, mark.dx / reach));
    const longitude = Math.asin(across) + turn;
    const facing = Math.cos(longitude);
    if (facing < MIN_FACING) {
      continue;
    }
    const x = Math.round(CENTRE + reach * Math.sin(longitude) - 0.5);
    const key = `${x}:${mark.row}`;
    const onHead = inside.has(key) || mark.row < top;
    if (!onHead || x < 0 || x >= SPRITE_GRID) {
      continue;
    }
    const held = placed.get(key);
    if (!held || held.facing < facing) {
      placed.set(key, { facing, pixel: { x, y: mark.row, fill: mark.fill } });
    }
  }
  const marked = new Map(body.map((p) => [`${p.x}:${p.y}`, p]));
  placed.forEach(({ pixel }, key) => marked.set(key, pixel));

  return [...marked.values()];
}

export function characterOf(seed: string, index: number = homeOf(seed)): Character {
  const one = SPRITES[index];
  const mask = MASKS[one.shape];
  const top = HEAD_TOP + Math.floor((10 - mask.length) / 2);
  const marks = marksOf(one, mask, top);

  return {
    animal: one.name,
    frames: Array.from({ length: FRAME_COUNT }, (_, k) => frameOf(one, mask, top, marks, TURN_RAD * Math.sin((2 * Math.PI * k) / FRAME_COUNT), k === BLINK_FRAME))
  };
}
