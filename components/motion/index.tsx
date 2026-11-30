'use client';

import { LazyMotion, MotionConfig, domAnimation, m, useInView } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import styles from './reveals.module.css';

type RevealProps = {
  children: ReactNode;
  className?: string;
};

export function OpeningReveal({ children, className = '' }: RevealProps) {
  return (
    <div className={`${styles.opening} ${className}`} data-motion="opening">
      {children}
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          <m.span
            aria-hidden="true"
            className={styles.openingRule}
            data-motion-accent=""
            initial={{ scaleX: 0.12 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, ease: [0.2, 0.75, 0.25, 1] }}
          />
        </LazyMotion>
      </MotionConfig>
    </div>
  );
}

export function LineupReveal({ children, className = '' }: RevealProps) {
  const section = useRef<HTMLDivElement>(null);
  const inView = useInView(section, { once: true, amount: 0.2 });

  return (
    <div
      ref={section}
      className={`${styles.lineup} ${className}`}
      data-motion="lineup"
      data-in-view={inView}
    >
      {children}
    </div>
  );
}
