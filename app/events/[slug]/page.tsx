import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import Link from 'next/link';
import { ActionLink, Arrow, EventArtwork, eventTime, statusText } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';
import { JsonLd } from '@/components/structured-data/JsonLd';
import { eventGraph, eventPath, eventState, findEvent, formatEventDate, pageMetadata, venue } from '@/lib/content';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const event = findEvent((await params).slug);
  if (!event) notFound();
  return pageMetadata({ title: event.title, description: event.description, path: eventPath(event) });
}

export default async function EventPage({ params }: Props) {
  await connection();
  const event = findEvent((await params).slug);
  if (!event) notFound();
  const state = eventState(event);
  const reservable = !event.sample && (state === 'scheduled' || state === 'rescheduled');
  return <main id="main-content" tabIndex={-1} className={styles.page}>
    <Link className={styles.back} href="/events"><Arrow />All events</Link>
    <div className={styles.detailGrid} id="event">
      <div>
        <h1 className={styles.detailTitle}>{event.title}<i>.</i></h1>
        <p className={styles.introText}>{event.description}</p>
        <dl className={styles.facts} id="entry">
          <div><dt>Date</dt><dd><time dateTime={event.startDate}>{formatEventDate(event.startDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</time></dd></div>
          <div><dt>Start time</dt><dd>{eventTime(event)}</dd></div>
          <div><dt>Status</dt><dd>{event.sample ? 'Sample event' : statusText(event)}</dd></div>
          <div><dt>Category</dt><dd>{event.category}</dd></div>
          {event.endDate && <div><dt>Ends</dt><dd><time dateTime={event.endDate}>{formatEventDate(event.endDate)}</time></dd></div>}
          {event.previousStartDate && <div><dt>Original date</dt><dd><time dateTime={event.previousStartDate}>{formatEventDate(event.previousStartDate)}</time></dd></div>}
          <div><dt>Venue</dt><dd><Link href="/visit">{venue.name}, {venue.locality}<Arrow diagonal /></Link></dd></div>
          {event.performer && <div><dt>Performer</dt><dd>{event.performer}</dd></div>}
          {event.minimumAge !== undefined && <div><dt>Age requirement</dt><dd>{event.minimumAge}+</dd></div>}
          {event.entry?.ticketRequired !== undefined && <div><dt>Ticket</dt><dd>{event.entry.ticketRequired ? 'Required for entry' : 'No ticket required'}</dd></div>}
          {event.entry?.acceptedId && <div><dt>Accepted ID</dt><dd>{event.entry.acceptedId.join(', ')}</dd></div>}
        </dl>
        <div className={styles.actions}>{reservable && <ActionLink href={`/reservations?event=${encodeURIComponent(event.slug)}`}>Preview a reservation</ActionLink>}<ActionLink href="/visit" secondary>Plan your visit</ActionLink></div>
        <p className={styles.note}>Ticket purchases are disabled in this preview.</p>
        {event.source && <p className={styles.source}><a href={event.source.url} target="_blank" rel="noopener noreferrer">Event listing source <Arrow diagonal /></a> · Verified {formatEventDate(event.source.verifiedOn, { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
      </div>
      <figure className={styles.poster}><EventArtwork event={event}/><figcaption>Concept artwork</figcaption></figure>
    </div>
    <JsonLd data={eventGraph(event)} />
  </main>;
}
