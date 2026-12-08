import { connection } from 'next/server';
import { BookingChat, BookingForm } from '@/components/booking';
import { PageIntro } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';
import { eventState, formatEventDate, pageMetadata, partitionEvents } from '@/lib/content';

export const metadata = pageMetadata({ title: 'Reservations', description: 'Choose an event date, group size and entry or table request in the local D-DROPP by Hammerzz reservation sandbox.', path: '/reservations' });

type BookingQuery = { event?: string | string[]; type?: string | string[] };

export default async function ReservationsPage({ searchParams }: { searchParams: Promise<BookingQuery> }) {
  await connection();
  const { event: selected, type } = await searchParams;
  const options = partitionEvents().upcoming.filter(event => !event.sample && ['scheduled', 'rescheduled'].includes(eventState(event))).map(event => ({
    value: event.slug,
    label: `${event.title} · ${formatEventDate(event.startDate, { day: 'numeric', month: 'short' })}`,
  }));
  const initialEvent = typeof selected === 'string' && options.some(option => option.value === selected) ? selected : undefined;
  const initialType = type === 'entry' || type === 'table' ? type : undefined;

  return <main id="main-content" tabIndex={-1} className={styles.page}>
    <PageIntro title="Reservations"><p>Choose an event date, set your group size and try an entry or table request. This sandbox simulates your reservation locally.</p></PageIntro>
    <div className={styles.bookingGrid}>
      <BookingChat options={options} initialEvent={initialEvent} initialType={initialType} />
      <BookingForm options={options} initialEvent={initialEvent} initialType={initialType} />
    </div>
  </main>;
}
