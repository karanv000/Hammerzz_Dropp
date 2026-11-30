import type { EventRecord } from '../contracts';
import { archiveAt, instant } from './dates';
import { events } from './records';

export { formatEventDate, eventState } from './dates';
export { eventPath, pageMetadata, eventGraph, venueGraph, faqGraph, previewOrigin } from './metadata';
export { events, venue, faqs } from './records';
export { validateEvent } from './validation';

export function findEvent(slug: string) {
  return events.find(event => event.slug === slug);
}

export function partitionEvents(now = new Date()) {
  const upcoming: EventRecord[] = [];
  const past: EventRecord[] = [];
  for (const event of events) {
    const group = now.getTime() >= archiveAt(event) ? past : upcoming;
    group.push(event);
  }
  upcoming.sort((a, b) => instant(a.startDate) - instant(b.startDate));
  past.sort((a, b) => instant(b.startDate) - instant(a.startDate));
  return { upcoming, past };
}
