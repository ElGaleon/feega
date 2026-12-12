import { describe, expect, it } from 'vitest';
import { AVATAR_COLORS, AVATAR_FACES, LOOK_COUNT, assignLooks, colorFrom, faceFrom, homeLookOf, nextSeed, sameLook } from './avatar-look';

const ORANGE_AND_BLUE_AND_GREY = /^#(f97316|fdba74|c2410c|2563eb|1e40af|93c5fd|64748b|cbd5e1|3f3f46)$/;

describe('avatar looks', () => {
  it('uses only orange, blue and neutral colours', () => {
    AVATAR_COLORS.forEach((color) => expect(color).toMatch(ORANGE_AND_BLUE_AND_GREY));
  });

  it('gives every seed in a project a different face and colour pair', () => {
    const seeds = Array.from({ length: LOOK_COUNT }, (_, at) => `seed-${at}`);
    const looks = assignLooks(seeds);

    expect(new Set(looks.map((look) => `${look.face}:${look.color}`)).size).toBe(LOOK_COUNT);
  });

  it('gives the first faces-many seeds different faces', () => {
    const looks = assignLooks(Array.from({ length: AVATAR_FACES.length }, (_, at) => `seed-${at}`));

    expect(new Set(looks.map((look) => look.face)).size).toBe(AVATAR_FACES.length);
  });

  it('moves a colliding seed to the next free slot', () => {
    const [first, second] = assignLooks(['same', 'same']);

    expect(sameLook(first, second)).toBe(false);
    expect(first).toEqual(homeLookOf('same'));
  });

  it('keeps the look of a seed stable', () => {
    expect(homeLookOf('maya')).toEqual(homeLookOf('maya'));
  });

  it('re-rolls a seed to a different look', () => {
    const seeds = ['a', 'b', 'c'];
    const next = nextSeed(seeds, 1);

    expect(sameLook(assignLooks(seeds.map((one, at) => (at === 1 ? next : one)))[1], assignLooks(seeds)[1])).toBe(false);
  });

  it('reads declared faces and colours only from the book', () => {
    expect(faceFrom(' Wink ')).toBe('wink');
    expect(faceFrom('robot')).toBeUndefined();
    expect(colorFrom('#F97316')).toBe('#f97316');
    expect(colorFrom('#8b5cf6')).toBeUndefined();
    expect(AVATAR_FACES).toContain('wide');
  });
});
