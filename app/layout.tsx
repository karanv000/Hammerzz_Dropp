import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-900.css';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './globals.css';
import '@/components/motion/feedback.css';
import { previewOrigin, venue } from '@/lib/content';

export const metadata: Metadata = {
  metadataBase: new URL(previewOrigin),
  title: { default: 'D-DROPP by Hammerzz · Vagator, Goa', template: '%s · D-DROPP by Hammerzz' },
  description: venue.description,
  robots: { index: false, follow: false, noarchive: true },
  icons: { icon: '/icon.png' },
};

export const viewport: Viewport = { themeColor: '#100e0f', colorScheme: 'dark' };

function Wordmark() {
  return <>
    <span className="wordmark-main">D-DROPP<span aria-hidden="true">.</span></span>
    <span className="wordmark-sub">BY HAMMERZZ</span>
  </>;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="site-header">
          <div className="site-header-inner">
            <Link className="wordmark" href="/" aria-label="D-DROPP by Hammerzz home"><Wordmark /></Link>
            <nav aria-label="Main navigation" className="site-nav">
              <Link href="/events">Events</Link>
              <Link href="/visit">Visit</Link>
              <Link className="nav-reserve" href="/reservations">Reserve <span aria-hidden="true">↗</span></Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="footer-inner">
            <div className="footer-brand">
              <Link className="wordmark" href="/" aria-label="D-DROPP by Hammerzz home"><Wordmark /></Link>
              <p>{venue.locality}, {venue.region}</p>
            </div>
            <nav aria-label="Footer navigation" className="footer-nav">
              <Link href="/events">Lineup</Link>
              <Link href="/visit">Directions</Link>
              <Link href="/reservations">Reservations</Link>
              <a href={venue.instagramUrl} rel="noreferrer">Instagram <span aria-hidden="true">↗</span></a>
            </nav>
            <p className="footer-preview"><span aria-hidden="true" /> Private review preview</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
