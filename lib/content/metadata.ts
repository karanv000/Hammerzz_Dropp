import type { Metadata } from 'next';
import type { EventRecord, EventStatus } from '../contracts';
import { faqs, venue, venueGoogleMaps } from './records';

function localPreviewOrigin(value?: string) {
  const fallback = 'http://127.0.0.1:3000';
  if (!value) return fallback;
  try {
    const url = new URL(value);
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    if (!local || url.protocol !== 'http:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return fallback;
    return url.origin;
  } catch {
    return fallback;
  }
}

export const previewOrigin = localPreviewOrigin(process.env.PREVIEW_ORIGIN);

function absolute(path: string) {
  const url = new URL(path, previewOrigin);
  if (!path.startsWith('/') || url.origin !== previewOrigin) throw new Error('Expected a local preview path.');
  return url.href;
}

export function eventPath(event: Pick<EventRecord, 'slug'>) {
  return '/events/' + event.slug;
}

export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const url = absolute(path);
  return {
    metadataBase: new URL(previewOrigin),
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', title, description, url, siteName: venue.name, locale: 'en_IN' },
    twitter: { card: 'summary', title, description },
    robots: { index: false, follow: false },
  };
}

function nightclub() {
  return {
    '@type': 'NightClub',
    '@id': absolute('/visit#nightclub'),
    name: venue.name,
    url: absolute('/visit'),
    description: venue.description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: venue.streetAddress,
      addressLocality: venue.locality,
      addressRegion: venue.region,
      postalCode: venue.postalCode,
      addressCountry: 'IN',
    },
    sameAs: [venue.instagramUrl],
  };
}

export function venueGraph() {
  return { '@context': 'https://schema.org', ...nightclub(), hasMap: venueGoogleMaps.url };
}

const schemaStatus: Record<EventStatus, string> = {
  scheduled: 'https://schema.org/EventScheduled',
  cancelled: 'https://schema.org/EventCancelled',
  rescheduled: 'https://schema.org/EventRescheduled',
  postponed: 'https://schema.org/EventPostponed',
};

export function eventGraph(event: EventRecord) {
  if (event.sample) return null;
  const url = absolute(eventPath(event));
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    '@id': url + '#event',
    url,
    name: event.title,
    description: event.description,
    startDate: event.startDate,
    ...(event.endDate && { endDate: event.endDate }),
    ...(event.status === 'rescheduled' && event.previousStartDate && { previousStartDate: event.previousStartDate }),
    eventStatus: schemaStatus[event.status],
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: nightclub(),
    ...(event.performer && { performer: { '@type': 'MusicGroup', name: event.performer } }),
    ...(event.minimumAge !== undefined && { typicalAgeRange: event.minimumAge + '-' }),
  };
}

export function faqGraph() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question', name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}
