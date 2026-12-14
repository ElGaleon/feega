import { CloudInterval } from '../../packages/pricing/src/prices';

export { ANNUAL_SAVING_PERCENT, CloudInterval, type CloudIntervalName } from '../../packages/pricing/src/prices';

const INTERVALS: readonly string[] = Object.values(CloudInterval);

export function isCloudInterval(value: unknown): value is CloudInterval {
  return typeof value === 'string' && INTERVALS.includes(value);
}
