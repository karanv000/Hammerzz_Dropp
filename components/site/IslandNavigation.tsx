'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMotionValueEvent, useScroll } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import styles from './island-navigation.module.css';

const destinations = [
  { href: '/events', label: 'Events' },
  { href: '/visit', label: 'Visit' },
  { href: '/reservations', label: 'Reserve' },
] as const;

export function IslandNavigation({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [compact, setCompact] = useState(false);
  const compactRef = useRef(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', y => {
    const next = y > (compactRef.current ? 42 : 84);
    if (next === compactRef.current) return;
    compactRef.current = next;
    setCompact(next);
  });

  return <header className={styles.dock} data-nav-compact={compact}>
    <div className={styles.island} data-nav-island>
      <Link className={`wordmark ${styles.home}`} href="/" aria-label="D-DROPP by Hammerzz home" aria-current={path === '/' ? 'page' : undefined}>
        {children}
      </Link>
      <nav className={styles.links} aria-label="Main navigation">
        {destinations.map(({ href, label }) => {
          const isReserve = href === '/reservations';
          const current = path === href ? 'page' : path.startsWith(href + '/') ? 'location' : undefined;
          return <Link key={href} href={href} className={isReserve ? styles.reserve : undefined} aria-current={current}>
            {label}
            {isReserve && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
              <path d="M5 19 19 5M6 5h13v13" />
            </svg>}
          </Link>;
        })}
      </nav>
    </div>
  </header>;
}
