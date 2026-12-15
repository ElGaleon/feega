import { describe, expect, it } from 'vitest';
import type { Source } from '../messages';
import { problemSlotOf, type ProblemPin } from './problem-pins';
import { problemTracking } from './problem-tracking.svelte';
import { Severity } from './site-issues';

const source: Source = { file: 'src/Hero.svelte', line: 23, col: 3 };
const pin: ProblemPin = { id: 'src/Hero.svelte:23', source, severity: Severity.Warning, problems: [] };

describe('problem badges follow the page', () => {
  it('asks the page to follow again after a reload, so a scroll can move the badge', () => {
    const followed: string[] = [];
    const tracking = problemTracking((slot) => followed.push(slot));
    tracking.sync([pin]);
    tracking.sync([pin]);

    tracking.drop();
    tracking.sync([pin]);

    expect(followed).toEqual([problemSlotOf(pin.id), problemSlotOf(pin.id)]);
  });
});
