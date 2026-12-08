export type EventStatus = 'scheduled' | 'cancelled' | 'rescheduled' | 'postponed';

export type PublishedSource = {
  url: string;
  verifiedOn: string;
};

export type EventRecord = {
  slug: string;
  title: string;
  category: string;
  description: string;
  startDate: string;
  endDate?: string;
  previousStartDate?: string;
  status: EventStatus;
  artwork: 'madmen' | 'carnival' | 'nye';
  source?: PublishedSource;
  sample?: true;
  performer?: string;
  minimumAge?: number;
  entry?: {
    ticketRequired?: boolean;
    acceptedId?: readonly string[];
  };
};

export type Faq = { question: string; answer: string };

export type VenueRecord = {
  name: string;
  locality: string;
  region: string;
  country: string;
  streetAddress?: string;
  postalCode?: string;
  description: string;
  instagramUrl: string;
  addressSource?: PublishedSource;
};

export type BookingOption = { value: string; label: string };
export type ReservationType = 'entry' | 'table';
export type BookingScenario = 'available' | 'retry';

export type BookingSelection = {
  event: string;
  partySize: number;
  type: ReservationType;
  scenario: BookingScenario;
  requestId: string;
};

export type BookingResult =
  | { status: 'accepted'; message: string; reference: string }
  | { status: 'invalid' | 'retry' | 'conflict'; message: string };
