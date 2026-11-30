import type { EventRecord, EventStatus } from '../contracts';

const dayInMilliseconds = 24 * 60 * 60 * 1000;

export function localMidnight(date: string) {
  return Date.parse(date.slice(0, 10) + 'T00:00:00+05:30');
}

export function instant(date: string) {
  return date.length === 10 ? localMidnight(date) : Date.parse(date);
}

// With no known finish, archive at the next local calendar day. This cutoff
// only controls the listing and is never published as an event end time.
export function archiveAt(event: Pick<EventRecord, 'startDate' | 'endDate'>) {
  if (event.endDate?.includes('T')) return Date.parse(event.endDate);
  return localMidnight(event.endDate ?? event.startDate) + dayInMilliseconds;
}

export function eventState(event: EventRecord, now = new Date()): EventStatus | 'past' {
  if (event.status === 'cancelled' || event.status === 'postponed') return event.status;
  return now.getTime() >= archiveAt(event) ? 'past' : event.status;
}

export function formatEventDate(value: string | Date, options?: Intl.DateTimeFormatOptions) {
  const dateOnly = typeof value === 'string' && value.length === 10;
  const date = typeof value === 'string' ? new Date(instant(value)) : value;
  const fields: Intl.DateTimeFormatOptions = options ?? {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    ...(dateOnly ? {} : { hour: 'numeric', minute: '2-digit', hour12: true, timeZoneName: 'short' }),
  };
  return new Intl.DateTimeFormat('en-IN', { ...fields, timeZone: 'Asia/Kolkata' }).format(date);
}
