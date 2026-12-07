import type { ProjectCard } from '$lib/projects/card';
import type { Db } from '$lib/server/db/client';
import { devicesOf } from '$lib/server/devices/store';
import { cardOf } from '$lib/server/projects/card-of';
import { projectsOf } from '$lib/server/projects/list';
import { listMemberships } from '$lib/server/repos/orgs';
import { chooseOrg } from '$lib/server/tenancy/context';
import { Runtime, chooseRuntime } from '../../../../packages/devices/src/runtime';
import { viewOf, type DeviceView } from '../../../../packages/devices/src/view';

export async function projectsHome(db: Db, userId: string, chosenOrgId: string | null, nowMs: number = Date.now()): Promise<{ projects: ProjectCard[]; devices: DeviceView[] }> {
  const membership = chooseOrg(await listMemberships(db, userId), chosenOrgId);
  if (!membership) {
    return { projects: [], devices: [] };
  }

  const devices = await devicesOf(db as never, membership.org.id, userId).catch(() => []);
  const projects = (await projectsOf(membership.org.id, db)).map(cardOf).map((card) => {
    const chosen = chooseRuntime({ projectId: card.id, devices, nowMs });
    const device = chosen.kind === Runtime.Device ? devices.find((candidate) => candidate.id === chosen.deviceId) : undefined;

    return { ...card, device: device ? { id: device.id, name: device.name } : null };
  });

  return { projects, devices: devices.map((device) => viewOf(device, nowMs)) };
}
