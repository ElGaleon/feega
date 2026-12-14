import { ToView, type ViewMessage } from '../messages';

export type ShotPair = { before: string | null; after: string | null };

export const visual = $state<{ shots: Record<number, ShotPair | null> }>({ shots: {} });

export function visualHeard(message: ViewMessage) {
  if (message.kind !== ToView.Visual) {
    return;
  }
  visual.shots[message.change] = message.before === null && message.after === null ? null : { before: message.before, after: message.after };
}
