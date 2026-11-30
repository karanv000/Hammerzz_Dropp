import { connection } from 'next/server';
import { LineupReveal } from '@/components/motion';
import { PageIntro, TicketList, VisitBand } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';
import { pageMetadata, partitionEvents } from '@/lib/content';

export const metadata = pageMetadata({ title: 'Events', description: 'Browse upcoming nights and past events at D-DROPP by Hammerzz in Vagator, Goa.', path: '/events' });

export default async function EventsPage() {
  await connection();
  const { upcoming, past } = partitionEvents();
  return <main id="main-content" tabIndex={-1}>
    <div className={styles.page}>
      <PageIntro title="THE LINEUP" eyebrow="Events / Vagator, Goa"><p>Dates, times and details for nights at D-DROPP by Hammerzz.</p></PageIntro>
      <section className={styles.innerSection} aria-labelledby="upcoming-events"><h2 className={styles.subheading} id="upcoming-events">Upcoming events</h2>
        {upcoming.length ? <LineupReveal><TicketList records={upcoming} /></LineupReveal> : <p className={styles.empty}>The next dates are yet to be announced.</p>}
      </section>
      <section className={styles.innerSection} aria-labelledby="past-events"><h2 className={styles.subheading} id="past-events">Past events</h2>
        {past.length ? <TicketList records={past} /> : <p className={styles.empty}>No past events are listed in this preview.</p>}
      </section>
      <section className={styles.innerSection} aria-labelledby="recurring-events"><h2 className={styles.subheading} id="recurring-events">Recurring nights</h2>
        <p className={styles.empty}>A recurring schedule has yet to be confirmed. Check the dated listings above when planning a night.</p>
      </section>
    </div>
    <VisitBand />
  </main>;
}
