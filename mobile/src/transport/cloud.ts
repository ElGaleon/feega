import { Route, type Item, type Proposal, type Thread, type ThreadEvent, type Transport, type Unsubscribe, type Verdict } from './types';

export const CLOUD_NEEDS = 'Feega Cloud team hosts (ticket 11) and a mobile-scoped endpoint on oh.feega.app.';

const notReady = (): never => {
  throw new Error(`CloudTransport needs ${CLOUD_NEEDS}`);
};

export class CloudTransport implements Transport {
  readonly route = Route.Cloud;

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
