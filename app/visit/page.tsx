import Link from 'next/link';
import { ActionLink, FaqSection, PageIntro } from '@/components/site/Editorial';
import { ClubPhotoFigure, VenueAddress } from '@/components/site/GuestJourney';
import { EntryGuide, GoogleReviewLink } from '@/components/site/VenueInformation';
import { WhatsAppLink } from '@/components/site/WhatsAppLink';
import styles from '@/components/site/editorial.module.css';
import { JsonLd } from '@/components/structured-data/JsonLd';
import { directionsUrl, pageMetadata, venue, venueGraph } from '@/lib/content';
import { clubPhotos } from '@/lib/content/club-media';

export const metadata = pageMetadata({ title: 'Visit', description: 'Find venue information for D-DROPP by Hammerzz in Vagator, Goa, and plan a night out.', path: '/visit' });

export default function VisitPage() {
  return <main id="main-content" tabIndex={-1}>
    <div className={styles.page}>
      <PageIntro title="Plan your visit"><p>{venue.description}</p></PageIntro>
      <section id="nightclub" className={styles.visitGrid} aria-labelledby="venue-title">
        <ClubPhotoFigure photo={clubPhotos.goldDecks} />
        <div className={styles.visitInfo}><h2 id="venue-title" className={styles.subheading}>{venue.name}</h2>
          <VenueAddress />
          {venue.addressSource && <p className={styles.source}>Address from the <a href={venue.addressSource.url} rel="noopener noreferrer" target="_blank">published event listing</a>.</p>}
          <div className={styles.actions}><ActionLink href={directionsUrl}>Get directions</ActionLink><WhatsAppLink /></div>
          <div className={styles.venueLinks}><GoogleReviewLink /><Link href="/reservations">Reservation preview</Link><a href={venue.instagramUrl} rel="noopener noreferrer" target="_blank">Venue Instagram ↗</a></div>
        </div>
      </section>
      <EntryGuide />
    </div>
    <FaqSection />
    <JsonLd data={venueGraph()} />
  </main>;
}
