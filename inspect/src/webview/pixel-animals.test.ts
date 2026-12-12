import { describe, expect, it } from 'vitest';
import { ANIMAL_COUNT, FRAME_COUNT, SPRITES, assignAnimals, characterOf } from './pixel-animals';

describe('pixel bots', () => {
  it('has 12 persona bots and 4 agent bots in one table', () => {
    expect(SPRITES).toHaveLength(16);
    expect(ANIMAL_COUNT).toBe(12);
    expect(new Set(SPRITES.slice(0, ANIMAL_COUNT).map((one) => one.name)).size).toBe(ANIMAL_COUNT);
  });

  it('draws a looping set of frames per bot', () => {
    SPRITES.forEach((_, index) => expect(characterOf('x', index).frames).toHaveLength(FRAME_COUNT));
  });

  it('shuts the eyes in the blink frame', () => {
    const { frames } = characterOf('x', 0);

    const eyes = (pixels: { fill: string }[]) => pixels.filter((one) => one.fill === '#f0eee9').length;

    expect(eyes(frames[4])).toBeLessThan(eyes(frames[0]));
  });

  it('gives every persona its own bot', () => {
    const seeds = Array.from({ length: ANIMAL_COUNT }, () => 'same');

    expect(new Set(assignAnimals(seeds)).size).toBe(ANIMAL_COUNT);
  });
});
