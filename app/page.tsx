import { connection } from 'next/server';
import { OpeningReveal, LineupReveal, ScrollProgress } from '@/components/motion';
import { ActionLink, FaqSection, TextLink, TicketList } from '@/components/site/Editorial';
import { ClubGallery, ClubIntro, FindVenue, PlanNight } from '@/components/site/GuestJourney';
import { GoogleReviews } from '@/components/site/VenueInformation';
import { HeroFilm } from '@/components/site/HeroFilm';
import { StageSpotlight } from '@/components/motion/StageInteraction';
import styles from '@/components/site/editorial.module.css';
import { JsonLd } from '@/components/structured-data/JsonLd';
import { faqGraph, pageMetadata, partitionEvents, venue } from '@/lib/content';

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
    <ScrollProgress />
    <section className={styles.hero} aria-labelledby="hero-heading">
      <HeroFilm />
      <StageSpotlight />
      <div className={styles.heroShade} aria-hidden="true" />
      <OpeningReveal className={styles.heroInner}>
        <h1 className={styles.heroTitle} id="hero-heading" data-opening-step>Goa, <span>turn it up.</span></h1>
        <p className={styles.heroCopy} data-opening-step><strong>{venue.name}</strong><br />Bollywood nights and live DJ sets in {venue.locality}, {venue.region}.</p>
        <div className={styles.heroControlRow}>
          <div className={styles.actions} data-opening-step="actions">
            <ActionLink href="/events" spring>Explore the lineup</ActionLink>
            <ActionLink href="/visit" secondary spring>Plan your visit</ActionLink>
          </div>
        </div>
      </OpeningReveal>
    </section>
    <ClubIntro />
    <LineupReveal>
      <section className={styles.section} aria-labelledby="home-lineup">
        <div className={styles.sectionHead}>
          <h2 id="home-lineup" className={`${styles.sectionTitle} ${styles.posterHeading}`}>{!upcoming.length && past.length ? 'Past events' : 'On the lineup'}<i aria-hidden="true">.</i></h2>
          <TextLink href="/events">All events</TextLink>
        </div>
        {preview.length ? <TicketList records={preview.slice(0, 3)} /> : <p>Dates will appear here when confirmed.</p>}
      </section>
    </LineupReveal>
    <ClubGallery />
    <PlanNight />
    <GoogleReviews />
    <FaqSection />
    <FindVenue />
    <JsonLd data={faqGraph()} />
  </main>;
}
