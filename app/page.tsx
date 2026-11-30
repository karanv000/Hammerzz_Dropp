import { connection } from 'next/server';
import { OpeningReveal, LineupReveal } from '@/components/motion';
import { ActionLink, Eyebrow, FaqSection, TextLink, TicketList, VisitBand } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';
import { JsonLd } from '@/components/structured-data/JsonLd';
import { faqGraph, pageMetadata, partitionEvents } from '@/lib/content';

export const metadata = pageMetadata({
  title: 'D-DROPP by Hammerzz | Nightlife in Vagator, Goa',
  description: 'Explore the lineup at D-DROPP by Hammerzz, a nightlife venue in Vagator, Goa, and plan your visit.',
  path: '/',
});

export default async function HomePage() {
  await connection();
  const { upcoming, past } = partitionEvents();
  const preview = upcoming.length ? upcoming : past;
  return <main id="main-content" tabIndex={-1}>
    <section className={styles.hero} aria-labelledby="hero-heading">
      <div className={styles.heroArt} aria-hidden="true" />
      <div className={styles.heroShade} aria-hidden="true" />
      <OpeningReveal className={styles.heroInner}>
        <Eyebrow>Vagator, Goa</Eyebrow>
        <h1 className={styles.heroTitle} id="hero-heading">AFTER <span>DARK.</span></h1>
        <p className={styles.heroCopy}>Nightlife at D-DROPP by Hammerzz.<br />Explore the nights ahead in Vagator, Goa.</p>
        <div className={styles.actions}><ActionLink href="/events">Explore the lineup</ActionLink><ActionLink href="/visit" secondary>Plan your visit</ActionLink></div>
      </OpeningReveal>
      <span className={styles.artCredit}>Concept artwork</span>
    </section>
    <LineupReveal>
      <section className={styles.section} aria-labelledby="home-lineup">
        <div className={styles.sectionHead}>
          <div><Eyebrow>{upcoming.length ? 'Upcoming events' : 'Event archive'}</Eyebrow><h2 id="home-lineup" className={styles.sectionTitle}>ON THE LINEUP<i>.</i></h2></div>
          <TextLink href="/events">All events</TextLink>
        </div>
        {preview.length ? <TicketList records={preview.slice(0, 3)} /> : <p>Dates will appear here when confirmed.</p>}
      </section>
    </LineupReveal>
    <VisitBand />
    <FaqSection />
    <JsonLd data={faqGraph()} />
  </main>;
}
