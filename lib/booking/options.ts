import type { BookingOption } from '@/lib/contracts';

export type BookingProps = { options: BookingOption[]; initialEvent?: string };

export const sandboxNight: BookingOption = { value: 'sandbox-night', label: 'Sandbox night · Any date' };

export const partySizes = Array.from({ length: 12 }, (_, index) => index + 1);

export function getBookingOptions({ options, initialEvent }: BookingProps) {
  const choices = [sandboxNight, ...options.filter(option => option.value !== sandboxNight.value)];
  const selected = choices.find(option => option.value === initialEvent) ?? sandboxNight;
  return { choices, selected };
}
