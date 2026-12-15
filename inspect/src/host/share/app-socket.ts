type DevMessage = { type?: unknown; event?: unknown };

const RELOAD_MESSAGES: readonly ((message: DevMessage) => boolean)[] = [
  (message) => message.type === 'ping',
  (message) => message.type === 'custom' && typeof message.event === 'string' && message.event.startsWith('vite:'),
  (message) => message.event === 'ping' || message.event === 'span-end',
  (message) => typeof message.event === 'string' && message.event.startsWith('client-')
];

function parsed(text: string): DevMessage | null {
  try {
    const value: unknown = JSON.parse(text);

    return typeof value === 'object' && value !== null ? (value as DevMessage) : null;
  } catch {
    return null;
  }
}

export function appMessageAllowed(text: string): boolean {
  const message = parsed(text);

  return message !== null && RELOAD_MESSAGES.some((allowed) => allowed(message));
}
