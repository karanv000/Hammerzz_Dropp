import { venueGoogleMaps } from './records';

export const googleReviewSnapshot = {
  rating: 4.7,
  scale: 5,
  checkedOn: '2026-11-30',
  sourceUrl: venueGoogleMaps.url,
} as const;

type GuestTestimonial = {
  quote: string;
  credit: string;
  sourceUrl: string;
};

// Populate only with a verified quote and approved attribution.
export const featuredGuestTestimonial: GuestTestimonial | null = null;
