import Image from 'next/image';
import Link from 'next/link';
import { CollageScroll, ParallaxMedia, ScrollShutter, SectionReveal } from '@/components/motion';
import { GalleryViewer } from '@/components/motion/GalleryViewer';
import { directionsUrl, venue } from '@/lib/content';
import { clubPhotoCredit, clubPhotos, type ClubPhoto } from '@/lib/content/club-media';
import { ActionLink, Arrow, TextLink } from './Editorial';
import { WhatsAppLink } from './WhatsAppLink';
import styles from './editorial.module.css';
import journey from './guest-journey.module.css';

export function ClubPhotoFigure({ photo, galleryIndex, parallax = false }: { photo: ClubPhoto; galleryIndex?: number; parallax?: boolean }) {
  const image = <Image src={photo.src} alt={photo.alt} width={1080} height={720} unoptimized />;
  return <figure className={galleryIndex === undefined ? journey.photo : `${journey.photo} ${journey.collageTile}`}
    data-reveal-item data-collage-tile={galleryIndex}>
    {galleryIndex === undefined ? (parallax ? <ScrollShutter><ParallaxMedia mode="photo" className={journey.photoWindow}>{image}</ParallaxMedia></ScrollShutter> : image) : <a
      href={photo.src}
      className={journey.galleryPreview}
      data-gallery-index={galleryIndex}
      aria-label={`Enlarge photo: ${photo.caption}`}
    >
      <ScrollShutter direction={galleryIndex % 2 === 0 ? 'right' : 'left'}>{image}</ScrollShutter>
      <span className={journey.expand} aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" focusable="false">
          <path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5" />
        </svg>
      </span>
    </a>}
    <figcaption>
      <a href={photo.post} target="_blank" rel="noreferrer" aria-label={`${photo.caption} on Instagram`}>
        {photo.caption}<Arrow diagonal />
      </a>
    </figcaption>
  </figure>;
}

export function VenueAddress() {
  return <address>
    {venue.streetAddress && <>{venue.streetAddress}<br /></>}
    {venue.locality}, {venue.region}{venue.postalCode && ` ${venue.postalCode}`}<br />
    {venue.country === 'IN' ? 'India' : venue.country}
  </address>;
}

export function ClubIntro() {
  return <section className={styles.section} id="the-club" aria-labelledby="club-heading">
    <div className={journey.introGrid}>
      <div>
        <h2 id="club-heading" className={styles.sectionTitle}>{venue.name}<i aria-hidden="true">.</i></h2>
        <p className={journey.lede}>{venue.description}</p>
        <div className={styles.actions}><ActionLink href="/visit" secondary>Explore the venue</ActionLink></div>
      </div>
      <ClubPhotoFigure photo={clubPhotos.redDecks} parallax />
    </div>
  </section>;
}

const galleryPhotos = [clubPhotos.goldDecks, clubPhotos.danceFloor, clubPhotos.crowd];

export function ClubGallery() {
  return <section className={journey.galleryBand} id="dance-floor" aria-labelledby="gallery-heading">
    <div className={styles.section}>
      <CollageScroll>
        <GalleryViewer photos={galleryPhotos} className={journey.collage}>
          <div className={journey.collageCopy}>
            <h2 id="gallery-heading" className={journey.collageTitle}>Big sound. <span>Good company.</span></h2>
            <p>From the DJ booth to the middle of the dance floor, this is D-DROPP after dark.</p>
          </div>
          {galleryPhotos.map((photo, index) => <ClubPhotoFigure key={photo.src} photo={photo} galleryIndex={index} />)}
        </GalleryViewer>
      </CollageScroll>
      <div className={journey.collageFooter}>
        <p className={journey.credit}>Photography by {clubPhotoCredit}</p>
        <TextLink href={venue.instagramUrl}>View Instagram</TextLink>
      </div>
    </div>
  </section>;
}

const reservationOptions = [
  { type: 'entry', title: 'Entry', label: 'Preview an entry request' },
  { type: 'table', title: 'Table', label: 'Preview a table request' },
] as const;

export function PlanNight() {
  return <section className={styles.section} aria-labelledby="plan-heading">
    <div className={journey.planGrid}>
      <div>
        <h2 className={styles.sectionTitle} id="plan-heading">Plan your night<i aria-hidden="true">.</i></h2>
        <p className={journey.lede}>Choose a date and group size, then try an entry or table request in the booking sandbox.</p>
      </div>
      <SectionReveal className={journey.reservationOptions}>
        {reservationOptions.map(({ type, title, label }) => (
          <Link data-reveal-item className={`${journey.reservationCard} motion-card`} href={`/reservations?type=${type}`} key={type}>
            <strong>{title}</strong>
            <span>{label}<Arrow diagonal /></span>
          </Link>
        ))}
      </SectionReveal>
    </div>
  </section>;
}

export function FindVenue() {
  return <section className={journey.locationBand} aria-labelledby="location-heading">
    <div className={`${styles.section} ${journey.locationGrid}`}>
      <h2 className={styles.sectionTitle} id="location-heading">Find us<i aria-hidden="true">.</i></h2>
      <VenueAddress />
      <div className={journey.locationActions}>
        <ActionLink href={directionsUrl}>Get directions</ActionLink>
        <WhatsAppLink />
      </div>
    </div>
  </section>;
}
