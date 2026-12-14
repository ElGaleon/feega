import { EventKind } from './types';

export const FOLLOW_UP_DAYS = 5;
export const FOLLOW_UP_ACTION = 'Follow up';
export const WAIT_ACTION = 'Wait for reply';
export const DEMO_ACTION = 'Demo';
export const BOOK_DEMO_ACTION = 'Book demo';

const DAY_LENGTH = 10;

export function dayPlus(iso: string, days: number) {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, DAY_LENGTH);
}

export function followUpCount(events: readonly { kind: EventKind }[]) {
  return events.filter((event) => event.kind === EventKind.FollowUp).length;
}

export function emailCount(events: readonly { kind: EventKind }[]) {
  return events.filter((event) => event.kind === EventKind.EmailSent).length;
}
