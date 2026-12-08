import type { EventRecord } from '../contracts';
import { archiveAt, instant } from './dates';
import { events, venue } from './records';

export { formatEventDate, eventState } from './dates';
export { eventPath, pageMetadata, eventGraph, venueGraph, faqGraph, previewOrigin } from './metadata';
export { events, venue, faqs, venueGoogleMaps } from './records';
export { validateEvent } from './validation';

const addressQuery = [venue.name, venue.streetAddress, venue.locality, venue.region, venue.postalCode, venue.country]
  .filter(Boolean).join(', ');

export const directionsUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(addressQuery);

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
