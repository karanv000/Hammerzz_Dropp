import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource-variable/zalando-sans';
import '@fontsource/unbounded/latin-900.css';
import './globals.css';
import '@/components/motion/feedback.css';
import { previewOrigin, venue } from '@/lib/content';
import { clubLogo } from '@/lib/content/club-media';
import { IslandNavigation } from '@/components/site/IslandNavigation';
import { WhatsAppLink } from '@/components/site/WhatsAppLink';
import { PointerHalo } from '@/components/motion/StageInteraction';

export const metadata: Metadata = {
  metadataBase: new URL(previewOrigin),
  title: { default: 'D-DROPP by Hammerzz · Vagator, Goa', template: '%s · D-DROPP by Hammerzz' },
  description: venue.description,
  robots: { index: false, follow: false, noarchive: true },
  icons: { icon: clubLogo },
};

export const viewport: Viewport = { themeColor: '#090909', colorScheme: 'dark' };

function Wordmark() {
  return <span className="wordmark-frame">
    <Image alt="" src={clubLogo} width={150} height={150} unoptimized />
  </span>;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <IslandNavigation><Wordmark /></IslandNavigation>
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
            <div className="footer-preview">
              <p><span aria-hidden="true" /> Review preview</p>
            </div>
          </div>
        </footer>
        <WhatsAppLink floating />
        <PointerHalo />
      </body>
    </html>
  );
}
