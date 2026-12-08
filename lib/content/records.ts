import type { EventRecord, Faq, VenueRecord } from '../contracts';
import { validateEvent } from './validation';

const verifiedOn = '2026-11-30';

export const venue: VenueRecord = {
  name: 'D-DROPP by Hammerzz',
  locality: 'Vagator',
  region: 'Goa',
  country: 'India',
  streetAddress: 'Survey No. 215, House No. 546/4, Ozran Beach Road',
  postalCode: '403509',
  description: 'D-DROPP by Hammerzz is a nightclub on Ozran Beach Road in Vagator, Goa, with Bollywood nights and live DJ sets.',
  instagramUrl: 'https://www.instagram.com/ddropphammerzz/',
  // Public ticketing address for owner review before launch.
  addressSource: { url: 'https://book.livefiesta.com/event/madmen-live-at-d-dropp-hammerzz', verifiedOn },
};

export const venueWhatsApp = {
  phone: '919112227782',
  source: { url: 'https://www.instagram.com/p/DgW9L0nxd-x/', verifiedOn },
};

export const venueGoogleMaps = {
  url: 'https://www.google.com/maps?cid=11620326536129209088',
  verifiedOn,
};

const districtEntry = {
  ticketRequired: true,
  acceptedId: ['Aadhaar', 'PAN card', 'driving licence', 'passport'],
} as const;

// Listings agree on start times. Their published durations or end times differ.
const lineup: EventRecord[] = [
  {
    slug: 'great-indian-bollywood-carnival-2026-12-04',
    title: 'The Great Indian Bollywood Carnival',
    category: 'Bollywood',
    description: 'DJ Lemon brings Bollywood favourites to the dance floor in Vagator for The Great Indian Bollywood Carnival.',
    startDate: '2026-12-04T22:00:00+05:30',
    status: 'scheduled',
    artwork: 'carnival',
    performer: 'DJ Lemon',
    minimumAge: 21,
    source: { url: 'https://book.livefiesta.com/events/the-great-indian-bollywood-carnival-at-d-dropp-hammerzz/goa', verifiedOn },
  },
  {
    slug: 'madmen-live-2026-12-06',
    title: 'MADMEN Live',
    category: 'DJ set',
    description: 'DJ Madoc and DJ Omen take the decks together as MADMEN for a Sunday night set at D-DROPP in Vagator.',
    startDate: '2026-12-06T22:00:00+05:30',
    status: 'scheduled',
    artwork: 'madmen',
    performer: 'MADMEN',
    minimumAge: 21,
    entry: districtEntry,
    source: { url: 'https://www.district.in/events/madmen-live-at-ddropp-hammerzz-dec6-2026-buy-tickets', verifiedOn },
  },
  {
    slug: 'nye-2027-2026-12-31',
    title: 'NYE 2027 at D-DROPP',
    category: 'New Year’s Eve',
    description: 'Count down to 2027 on the dance floor at D-DROPP. The New Year’s Eve party starts at 9 PM on Thursday, 31 December.',
    startDate: '2026-12-31T21:00:00+05:30',
    status: 'scheduled',
    artwork: 'nye',
    minimumAge: 21,
    entry: districtEntry,
    source: { url: 'https://www.district.in/events/nye-2027-the-biggest-new-year-eve-at-ddropp-dec31-2026-buy-tickets', verifiedOn },
  },
];

export const events = lineup.map(validateEvent);

if (new Set(events.map(event => event.slug)).size !== events.length) {
  throw new Error('Each event needs a unique slug.');
}

export const faqs: Faq[] = [
  {
    question: 'Where is D-DROPP by Hammerzz?',
    answer: 'D-DROPP is on Ozran Beach Road in Vagator, North Goa. When arranging a ride, use the Vagator address on the Visit page.',
  },
  {
    question: 'What time does the music start?',
    answer: 'Each event page lists its start time in Indian Standard Time (IST, UTC+05:30). Check the listing for the night you plan to attend.',
  },
  {
    question: 'What do I need for entry?',
    answer: 'Open your event page for its age limit and any published ID or ticket requirements. Check the organiser’s listing for the latest entry rules before travelling.',
  },
  {
    question: 'Can I reserve a table here?',
    answer: 'You can try the reservation form in this private preview. It simulates a request locally. Contact the venue directly to confirm a table.',
  },
];
