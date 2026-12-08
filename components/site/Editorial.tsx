import Link from 'next/link';
import type { ReactNode } from 'react';
import { SpringLink, TicketCue } from '@/components/motion';
import { eventPath, eventState, faqs, formatEventDate, venue } from '@/lib/content';
import type { EventRecord } from '@/lib/contracts';
import styles from './editorial.module.css';

export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d={diagonal ? 'M5 19 19 5M6 5h13v13' : 'M3 12h17m-7-7 7 7-7 7'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" strokeLinejoin="miter" />
    </svg>
  );
}

export function ActionLink({ href, children, secondary = false, spring = false }: { href: string; children: ReactNode; secondary?: boolean; spring?: boolean }) {
  const Component = spring ? SpringLink : Link;
  return <Component className={`${styles.action} ${secondary ? styles.secondary : styles.primary} motion-pressable`} href={href}>{children}<Arrow diagonal /></Component>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link className={styles.textLink} href={href}>{children}<Arrow diagonal /></Link>;
}

export function statusText(event: EventRecord) {
  const state = eventState(event);
  return state === 'past' ? 'Past event' : state.charAt(0).toUpperCase() + state.slice(1);
}

export function eventTime(event: EventRecord) {
  return event.startDate.includes('T') ? formatEventDate(event.startDate, { hour: 'numeric', minute: '2-digit', hour12: true }) + ' IST' : 'Time to be confirmed';
}

export function EventArtwork({ event }: { event: EventRecord }) {
  return <div aria-hidden="true" className={`${styles.eventArt} ${styles[event.artwork]}`}><span>{event.artwork === 'nye' ? 'NYE' : event.artwork === 'carnival' ? 'CARNIVAL' : 'MADMEN'}</span></div>;
}

export function TicketList({ records }: { records: EventRecord[] | readonly EventRecord[] }) {
  return <ul className={styles.tickets}>
    {records.map(event => (
      <TicketCue key={event.slug}>
        <Link className={`${styles.ticket} motion-card`} href={eventPath(event)}>
          <span className={styles.ticketDate} aria-hidden="true">
            <span>{formatEventDate(event.startDate, { month: 'short' })}</span>
            <b>{formatEventDate(event.startDate, { day: '2-digit' })}</b>
            <span>{formatEventDate(event.startDate, { year: 'numeric' })}</span>
          </span>
          <EventArtwork event={event} />
          <span className={styles.ticketBody}>
            <span className={styles.smallLabel}>{event.sample ? 'Sample event' : event.category}<span className={styles.mobileStatus}> / {statusText(event)}</span></span>
            <strong>{event.title}</strong>
            <span className={styles.ticketMeta}><time dateTime={event.startDate}>{formatEventDate(event.startDate, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</time><span aria-hidden="true"> / </span>{eventTime(event)}</span>
          </span>
          <span className={styles.ticketSide}><span>{statusText(event)}</span><span className={styles.ticketArrow}><Arrow diagonal /></span></span>
        </Link>
      </TicketCue>
    ))}
  </ul>;
}

export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return <div className={styles.intro}><h1>{title}<i>.</i></h1><div className={styles.introText}>{children}</div></div>;
}

export function FaqSection() {
  return <section className={`${styles.section} ${styles.faq}`} aria-labelledby="faq-title">
    <h2 className={styles.sectionTitle} id="faq-title">The FAQ<i>.</i></h2>
    <div className={styles.questions}>{faqs.map(faq => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true" /></summary><p>{faq.answer}</p></details>)}</div>
  </section>;
}

export function VisitBand() {
  return <section className={styles.visitBand} aria-labelledby="visit-band-heading">
    <div><h2 id="visit-band-heading">Find us<i>.</i></h2><p>{venue.locality}, {venue.region}</p></div>
    <ActionLink href="/visit" secondary>Plan your visit</ActionLink>
  </section>;
}
