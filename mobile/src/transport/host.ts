import { Route, type Item, type Proposal, type Thread, type ThreadEvent, type Transport, type Unsubscribe, type Verdict } from './types';

export const HOST_NEEDS = 'Host mode tickets 2, 3 and 4: pairing, relay admission and the attach protocol.';

const notReady = (): never => {
  throw new Error(`HostTransport needs ${HOST_NEEDS}`);
};

export class HostTransport implements Transport {
  readonly route = Route.Host;

  listThreads(): Promise<Thread[]> {
    return notReady();
  }

  history(_threadId: string): Promise<Item[]> {
    return notReady();
  }

  watch(_threadId: string, _onEvent: (event: ThreadEvent) => void): Unsubscribe {
    return notReady();
  }

  send(_threadId: string, _text: string): Promise<void> {
    return notReady();
  }

  proposals(): Promise<Proposal[]> {
    return notReady();
  }

  decide(_proposalId: string, _verdict: Verdict): Promise<void> {
    return notReady();
  }
}
