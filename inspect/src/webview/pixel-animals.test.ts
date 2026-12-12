import { describe, expect, it } from 'vitest';
import { ANIMAL_COUNT, LOOKS, Pose, SPRITES, assignAnimals, poseOf, poseToward } from './pixel-animals';

const WHITE = '#ffffff';

describe('pixel bots', () => {
  it('has 12 persona bots and 4 agent bots in one table', () => {
    expect(SPRITES).toHaveLength(16);
    expect(ANIMAL_COUNT).toBe(12);
    expect(new Set(SPRITES.slice(0, ANIMAL_COUNT).map((one) => one.name)).size).toBe(ANIMAL_COUNT);
  });

  it('draws every bot in all nine poses with one body colour and white eyes', () => {
    SPRITES.forEach((one, index) => {
      Object.values(Pose).forEach((pose) => {
        const fills = new Set(poseOf(index, pose, false).map((pixel) => pixel.fill));

        expect(fills).toEqual(new Set([one.body, WHITE]));
      });
    });
  });

  it('narrows the far eye when the bot looks sideways', () => {
    const eyes = (pose: Pose) => poseOf(0, pose, false).filter((pixel) => pixel.fill === WHITE).length;

    expect(eyes(Pose.Right)).toBeLessThan(eyes(Pose.Front));
  });

  it('shuts the eyes to one pixel tall on a blink', () => {
    const eyes = (blink: boolean) => poseOf(0, Pose.Front, blink).filter((pixel) => pixel.fill === WHITE).length;

    expect(eyes(true)).toBeLessThan(eyes(false));
  });

  it('picks the pose from the look direction', () => {
    Object.values(Pose).forEach((pose) => expect(poseToward(LOOKS[pose].dx, LOOKS[pose].dy)).toBe(pose));
  });

  it('gives every persona its own bot', () => {
    expect(new Set(assignAnimals(Array.from({ length: ANIMAL_COUNT }, () => 'same'))).size).toBe(ANIMAL_COUNT);
  });
});
