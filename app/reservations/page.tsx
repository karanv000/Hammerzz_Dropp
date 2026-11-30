import { connection } from 'next/server';
import { BookingChat, BookingForm } from '@/components/booking';
import { PageIntro } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';
import { eventState, formatEventDate, pageMetadata, partitionEvents } from '@/lib/content';

export const metadata = pageMetadata({ title: 'Reservations', description: 'Try a private, simulated D-DROPP by Hammerzz reservation using sample guest details.', path: '/reservations' });

export default async function ReservationsPage({ searchParams }: { searchParams: Promise<{ event?: string | string[] }> }) {
  await connection();
  const { event: selected } = await searchParams;
  const options = partitionEvents().upcoming.filter(event => !event.sample && ['scheduled', 'rescheduled'].includes(eventState(event))).map(event => ({
    value: event.slug,
    label: `${event.title} · ${formatEventDate(event.startDate, { day: 'numeric', month: 'short' })}`,
  }));
  const initialEvent = typeof selected === 'string' && options.some(option => option.value === selected) ? selected : undefined;

  return <main id="main-content" tabIndex={-1} className={styles.page}>
    <PageIntro title="RESERVATIONS" eyebrow="Booking sandbox"><p>Try a reservation in this private preview. Use the sample guest details to explore the flow. No request is sent to the venue.</p></PageIntro>
    <div className={styles.bookingGrid}><BookingChat options={options} initialEvent={initialEvent} /><BookingForm options={options} initialEvent={initialEvent} /></div>
  </main>;
}
