import Image from 'next/image';
import Link from 'next/link';
import { ScrollRule, SectionReveal } from '@/components/motion';
import { eventPath, events, formatEventDate } from '@/lib/content';
import { clubPhotoCredit, clubPhotos } from '@/lib/content/club-media';
import { featuredGuestTestimonial, googleReviewSnapshot } from '@/lib/content/guest-reviews';
import { Arrow } from './Editorial';
import editorial from './editorial.module.css';
import styles from './venue-information.module.css';

export function GoogleReviewLink({ className }: { className?: string }) {
  return <a className={className} href={googleReviewSnapshot.sourceUrl} target="_blank" rel="noreferrer">
    Read reviews on Google <Arrow diagonal />
  </a>;
}

export function GoogleReviews() {
  const crowd = clubPhotos.crowd;
  const testimonial = featuredGuestTestimonial;
  const snapshotDate = formatEventDate(googleReviewSnapshot.checkedOn, { day: 'numeric', month: 'short', year: 'numeric' });
  return <section className={styles.reviewBand} aria-labelledby="google-reviews-heading">
    <div className={editorial.section}>
      <div className={styles.reviewIntro}>
        <h2 className={editorial.sectionTitle} id="google-reviews-heading">What guests are saying<i aria-hidden="true">.</i></h2>
        <p className={styles.copy}>Read guest reviews on Google and get a feel for the room before your night out.</p>
      </div>
      <ScrollRule />
      <SectionReveal className={styles.reviewGrid}>
        <article className={styles.cardSlot} data-review-card data-reveal-item>
          <div className={`${styles.reviewCard} ${styles.ratingCard}`}>
            <h3>Rated on Google</h3>
            <p className={styles.score}>{googleReviewSnapshot.rating}<span> / {googleReviewSnapshot.scale}</span></p>
            <p className={styles.reviewNote}>Checked <time dateTime={googleReviewSnapshot.checkedOn}>{snapshotDate}</time></p>
            <GoogleReviewLink className={styles.reviewLink} />
          </div>
        </article>
        <article className={styles.cardSlot} data-review-card data-reveal-item>
          <div className={`${styles.reviewCard} ${styles.photoCard}`}>
            <Image src={crowd.src} alt={crowd.alt} width={1080} height={720} unoptimized />
            <div className={styles.photoCaption}>
              <h3>In the crowd</h3>
              <p className={styles.reviewNote}>Photo by {clubPhotoCredit}</p>
              <Link className={styles.reviewLink} href="#gallery-heading">See the dance floor <Arrow diagonal /></Link>
            </div>
          </div>
        </article>
        <article className={styles.cardSlot} data-review-card data-reveal-item>
          <div className={`${styles.reviewCard} ${styles.quoteCard}`}>
            <span className={styles.quoteMark} aria-hidden="true">“</span>
            <h3>Guest voices</h3>
            {testimonial ? <figure>
              <blockquote cite={testimonial.sourceUrl}><p>{testimonial.quote}</p></blockquote>
              <figcaption><a className={styles.reviewLink} href={testimonial.sourceUrl} target="_blank" rel="noreferrer">{testimonial.credit} <Arrow diagonal /></a></figcaption>
            </figure> : <>
              <p className={styles.quoteText}>First-hand stories from nights at D-DROPP.</p>
              <p className={styles.reviewNote}>Preview slot · guest quote pending approval</p>
            </>}
          </div>
        </article>
      </SectionReveal>
    </div>
  </section>;
}

const publishedEntry = events.filter(event => !event.sample && (event.minimumAge !== undefined || event.entry));

export function EntryGuide() {
  return <section className={styles.entryGuide} aria-labelledby="entry-guide-heading">
    <SectionReveal className={styles.entryGrid}>
      <div data-reveal-item>
        <h2 className={editorial.sectionTitle} id="entry-guide-heading">Entry and arrival<i aria-hidden="true">.</i></h2>
        <p className={styles.copy}>Set your drop-off to D-DROPP on Ozran Beach Road. For the exact entrance or step-free access, ask the venue before you travel.</p>
        <p className={styles.copy}>Check your event’s listing for the latest entry rules.</p>
      </div>
      <ul className={styles.entryList} aria-label="Published event entry requirements" data-reveal-item>
        {publishedEntry.map(event => {
          const notes = [
            event.minimumAge !== undefined && `${event.minimumAge}+`,
            event.entry?.ticketRequired === true && 'Ticket required',
            event.entry?.ticketRequired === false && 'No ticket required',
            event.entry?.acceptedId && 'ID required',
          ].filter(Boolean);
          return <li key={event.slug}>
            <Link className={styles.entryLink} href={`${eventPath(event)}#entry`}>
              <span><strong>{event.title}</strong><small>{notes.join(' · ')}</small></span>
              <Arrow diagonal />
            </Link>
          </li>;
        })}
      </ul>
    </SectionReveal>
  </section>;
}
