import { describe, it, expect } from 'vitest';
import { AVATAR_FACE_SPECS, BALL_RADIUS, GAZE_ARC, GAZE_REACH_PX, MAX_ANGLE } from './avatar-faces';

const REST_PITCH = 5.5;

describe('avatar gaze stays inside the projection clamp', () => {
  it('never pushes a feature to MAX_ANGLE, at full swing, on any face', () => {
    for (const [name, spec] of Object.entries(AVATAR_FACE_SPECS)) {
      for (const f of spec.features) {
        for (const flip of [1, -1]) {
          const x = Math.abs(flip * (f.x + spec.yaw)) + GAZE_ARC;
          const y = Math.abs(f.y + REST_PITCH) + GAZE_ARC;
          const angle = Math.hypot(x, y) / BALL_RADIUS;
          const where = `${name} feature (mirror ${flip < 0})`;
          expect(angle, `${where} reaches ${angle.toFixed(3)}rad`).toBeLessThan(MAX_ANGLE);
        }
      }
    }
  });

  it('tanh saturation cannot exceed the swing, however far the pointer is', () => {
    for (const d of [0, 100, 260, 1000, 100000]) {
      expect(Math.abs(GAZE_ARC * Math.tanh(d / GAZE_REACH_PX))).toBeLessThanOrEqual(GAZE_ARC);
    }
  });
});
