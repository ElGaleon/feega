import type { EditConfirm } from './destination';

export const ANSWER_TIMEOUT_MS = 5 * 60 * 1000;

type Ports = { post: (id: number, confirm: EditConfirm) => unknown; timeoutMs?: number };

export function userAsk({ post, timeoutMs = ANSWER_TIMEOUT_MS }: Ports) {
  let next = 0;
  const waiting = new Map<number, (yes: boolean) => void>();

  const answer = (id: number, yes: boolean) => {
    waiting.get(id)?.(yes);
    waiting.delete(id);
  };

  const ask = (confirm: EditConfirm) =>
    new Promise<boolean>((resolve) => {
      const id = ++next;
      const timer = setTimeout(() => answer(id, false), timeoutMs);
      waiting.set(id, (yes) => (clearTimeout(timer), resolve(yes)));
      post(id, confirm);
    });

  return { ask, answer };
}
