import { describe, expect, it } from 'vitest';
import { deviceHost, type Starter } from './device-host';

const SESSION = { id: 'ses-1', url: 'https://x/s/ses-1' };

function rig(behaviour: 'shares' | 'exits' | 'silent') {
  const started: string[] = [];
  const stopped: string[] = [];
  const start: Starter = async (dir, events) => {
    started.push(dir);
    if (behaviour === 'shares') {
      events.onShare(SESSION);
    }
    if (behaviour === 'exits') {
      events.onExit('port busy');
    }

    return { stop: async () => void stopped.push(dir) };
  };

  return { host: deviceHost({ start, timeoutMs: 20 }), started, stopped };
}

describe('deviceHost', () => {
  it('starts the editor for the folder and returns the session it shared', async () => {
    const { host, started } = rig('shares');

    expect(await host.open('/work/shop')).toEqual(SESSION);
    expect(started).toEqual(['/work/shop']);
  });

  it('reuses the running host for a folder instead of starting a second one', async () => {
    const { host, started } = rig('shares');

    await host.open('/work/shop');
    await host.open('/work/shop');

    expect(started).toEqual(['/work/shop']);
  });

  it('fails with the reason when the editor exits before sharing, and tries again next time', async () => {
    const { host, started } = rig('exits');

    await expect(host.open('/work/shop')).rejects.toThrow('port busy');
    await expect(host.open('/work/shop')).rejects.toThrow('port busy');

    expect(started).toHaveLength(2);
  });

  it('gives up and stops the editor when nothing is shared in time', async () => {
    const { host, stopped } = rig('silent');

    await expect(host.open('/work/shop')).rejects.toThrow('did not share in time');
    expect(stopped).toEqual(['/work/shop']);
  });

  it('stops every host it started', async () => {
    const { host, stopped } = rig('shares');
    await host.open('/a');
    await host.open('/b');

    await host.stopAll();

    expect(stopped.sort()).toEqual(['/a', '/b']);
  });
});
