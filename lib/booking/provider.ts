import type { ReservationType } from '@/lib/contracts';

// Server-only contract for a future, explicitly approved provider implementation.
// Availability must come from the configured provider and be rechecked on submission.
// Send the stable request ID as its idempotency key. A confirmation can be shown only
// after the provider has accepted that submission and returned its booking reference.
// The preview intentionally does not configure or instantiate a provider.
type ProviderSelection = { event: string; partySize: number; type: ReservationType };

export interface ReservationProvider {
  checkAvailability(selection: ProviderSelection): Promise<{ available: boolean }>;
  submit(selection: ProviderSelection, requestId: string): Promise<
    | { status: 'accepted'; providerReference: string }
    | { status: 'unavailable' | 'retry' | 'unknown' }
  >;
}
