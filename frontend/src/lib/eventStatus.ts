export type EventStatus = 'open' | 'sold-out' | 'started';

/** Single source of truth for whether an event can be booked right now. */
export function eventStatus(
  event: { dateTime: string; seatsAvailable: number },
  now: Date = new Date(),
): EventStatus {
  if (new Date(event.dateTime) <= now) return 'started';
  if (event.seatsAvailable < 1) return 'sold-out';
  return 'open';
}
