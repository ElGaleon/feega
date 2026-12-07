import { RequestEvent } from '../../../packages/devices/src/request';
import type { Platform } from '../../../packages/devices/src/device';
import type { LocalProjects } from './device-projects';

export type Credentials = { id: string; secret: string };

export enum LinkEnd {
  Refused = 'refused'
}

export enum Linked {
  SignedOut = 'signed-out',
  Declined = 'declined',
  Revoked = 'revoked',
  Up = 'up'
}

export type Answer = { event: RequestEvent.Opened; sessionId: string } | { event: RequestEvent.Failed; failure: string };

export type PendingOpen = { id: string; projectId: string };

export type DeviceApi = {
  register: (name: string, platform: Platform) => Promise<Credentials>;
  approve: (id: string, secret: string) => Promise<void>;
  link: (creds: Credentials, known: string[]) => Promise<{ requests: PendingOpen[] } | LinkEnd>;
  answer: (creds: Credentials, requestId: string, answer: Answer) => Promise<void>;
};

type Deps = {
  api: DeviceApi;
  signedIn: () => boolean;
  consent: () => Promise<boolean>;
  creds: { get: () => Credentials | null; set: (creds: Credentials) => void; clear: () => void };
  identity: { name: string; platform: Platform };
  local: LocalProjects;
  host: (dir: string) => Promise<{ id: string; url: string }>;
};

const NOT_HERE = 'not on this computer';

export function deviceLink({ api, signedIn, consent, creds, identity, local, host }: Deps) {
  let stopped: Linked.Declined | Linked.Revoked | null = null;

  async function enrol(): Promise<Credentials | null> {
    if (!(await consent())) {
      stopped = Linked.Declined;

      return null;
    }

    const made = await api.register(identity.name, identity.platform);
    await api.approve(made.id, made.secret);
    creds.set(made);

    return made;
  }

  async function answerOne(held: Credentials, request: PendingOpen): Promise<void> {
    const dir = local.dirOf(request.projectId);
    if (!dir) {
      await api.answer(held, request.id, { event: RequestEvent.Failed, failure: NOT_HERE });

      return;
    }

    const answer: Answer = await host(dir).then(
      (session): Answer => ({ event: RequestEvent.Opened, sessionId: session.id }),
      (failure: Error): Answer => ({ event: RequestEvent.Failed, failure: failure.message })
    );
    await api.answer(held, request.id, answer);
  }

  async function tick(): Promise<Linked> {
    if (!signedIn()) {
      return Linked.SignedOut;
    }
    if (stopped) {
      return stopped;
    }

    const held = creds.get() ?? (await enrol());
    if (!held) {
      return Linked.Declined;
    }

    const linked = await api.link(held, local.known());
    if (linked === LinkEnd.Refused) {
      creds.clear();
      stopped = Linked.Revoked;

      return Linked.Revoked;
    }

    for (const request of linked.requests) {
      await answerOne(held, request);
    }

    return Linked.Up;
  }

  return { tick };
}
