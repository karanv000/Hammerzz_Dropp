import { ActionLink, Eyebrow, FaqSection, PageIntro } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';
import { JsonLd } from '@/components/structured-data/JsonLd';
import { pageMetadata, venue, venueGraph } from '@/lib/content';

export const metadata = pageMetadata({ title: 'Visit', description: 'Find venue information for D-DROPP by Hammerzz in Vagator, Goa, and plan a night out.', path: '/visit' });

export default function VisitPage() {
  const addressQuery = [venue.name, venue.streetAddress, venue.locality, venue.region, venue.postalCode, venue.country].filter(Boolean).join(', ');
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressQuery)}`;
  return <main id="main-content" tabIndex={-1}>
    <div className={styles.page}>
      <PageIntro title="PLAN YOUR VISIT" eyebrow="Venue guide"><p>{venue.description}</p></PageIntro>
      <section id="nightclub" className={styles.visitGrid} aria-labelledby="venue-title">
        <div className={styles.visitVisual} role="img" aria-label="Nightlife concept artwork"><span className={styles.artCredit}>Concept artwork</span></div>
        <div className={styles.visitInfo}><Eyebrow>{venue.locality}, {venue.region}</Eyebrow><h2 id="venue-title" className={styles.subheading}>{venue.name}</h2>
          <address>{venue.streetAddress && <>{venue.streetAddress}<br /></>}{venue.locality}, {venue.region}{venue.postalCode && ` ${venue.postalCode}`}<br />{venue.country === 'IN' ? 'India' : venue.country}</address>
          {venue.addressSource && <p className={styles.source}>Address from the <a href={venue.addressSource.url} rel="noopener noreferrer" target="_blank">published event listing</a>.</p>}
          <div className={styles.actions}><ActionLink href={mapUrl}>Get directions</ActionLink><ActionLink secondary href="/reservations">Reservation preview</ActionLink></div>
          <div className={styles.venueLinks}><a href={venue.instagramUrl} rel="noopener noreferrer" target="_blank">Venue Instagram ↗</a></div>
        </div>
      </section>
    </div>
    <FaqSection />
    <JsonLd data={venueGraph()} />
  </main>;
}
