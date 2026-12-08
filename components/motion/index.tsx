'use client';

import Link from 'next/link';
import { LazyMotion, MotionConfig, domAnimation, m, useInView, useReducedMotion, useScroll, useTransform, type MotionStyle } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import styles from './reveals.module.css';

type RevealProps = {
  children: ReactNode;
  className?: string;
};

const MotionLink = m.create(Link);

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return <LazyMotion features={domAnimation} strict>
    <m.div
      className={styles.scrollProgress}
      data-scroll-progress
      aria-hidden="true"
      style={{ scaleX: scrollYProgress }}
    />
  </LazyMotion>;
}

export function ParallaxMedia({ className, children, mode }: RevealProps & { mode: 'hero' | 'photo' }) {
  const bounds = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const hero = mode === 'hero';
  const { scrollYProgress } = useScroll({ target: bounds, offset: [hero ? 'start start' : 'start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], hero ? ['0%', '14%'] : ['-10%', '10%']);

  return <div className={className} ref={bounds} aria-hidden={hero || undefined}>
    <LazyMotion features={domAnimation} strict>
      <m.div className={hero ? styles.heroCamera : styles.photoCamera} data-parallax-media={mode} style={reduced ? undefined : { y }}>
        {children}
      </m.div>
    </LazyMotion>
  </div>;
}

export function ScrollShutter({ children, direction = 'right' }: { children: ReactNode; direction?: 'left' | 'right' }) {
  const frame = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'start 49%'] });
  const scaleX = useTransform(scrollYProgress, [0, .07, 1], [.62, .62, 0]);
  const opacity = useTransform(scrollYProgress, [0, .07, .92, 1], [0, .96, .96, 0]);

  return <div className={styles.shutterFrame} ref={frame} data-shutter-frame>
    {children}
    <LazyMotion features={domAnimation} strict>
      <m.span
        className={styles.shutter}
        data-scroll-shutter={direction}
        aria-hidden="true"
        style={reduced ? undefined : { scaleX, opacity }}
      />
    </LazyMotion>
  </div>;
}

export function ScrollRule() {
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 82%', 'start 27%'] });
  return <div ref={track} className={styles.ruleTrack} aria-hidden="true">
    <LazyMotion features={domAnimation} strict>
      <m.span className={styles.scrollRule} data-scroll-rule style={reduced ? undefined : { scaleX: scrollYProgress }} />
    </LazyMotion>
  </div>;
}

export function CollageScroll({ children }: { children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: scene, offset: ['start end', 'end start'] });
  const drift = useTransform(scrollYProgress, [0, 1], [-1, 1]);

  return <div ref={scene}>
    <LazyMotion features={domAnimation} strict>
      <m.div data-collage-scene style={reduced ? undefined : { '--collage-drift': drift } as MotionStyle}>{children}</m.div>
    </LazyMotion>
  </div>;
}

export function TicketCue({ children }: { children: ReactNode }) {
  const row = useRef<HTMLLIElement>(null);
  const entered = useInView(row, { once: true, amount: 0.18 });
  return <li className={styles.ticketCue} ref={row} data-ticket-entered={entered}>{children}</li>;
}

export function SpringLink({ href, className, children }: RevealProps & { href: string }) {
  const reduced = useReducedMotion();
  return <LazyMotion features={domAnimation} strict>
    <MotionLink
      href={href}
      className={className}
      data-motion-gesture
      whileHover={reduced ? undefined : { y: -5 }}
      whileTap={reduced ? undefined : { scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 460, damping: 26 }}
    >{children}</MotionLink>
  </LazyMotion>;
}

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

type SectionProps = RevealProps & { kind?: 'lineup' | 'section' };

export function SectionReveal({ children, className = '', kind = 'section' }: SectionProps) {
  const section = useRef<HTMLDivElement>(null);
  const inView = useInView(section, { once: true, amount: 0.2 });

  return (
    <div
      ref={section}
      className={kind === 'section' ? `${styles.section} ${className}` : className || undefined}
      data-motion={kind}
      data-in-view={inView}
    >
      {children}
    </div>
  );
}

export function LineupReveal(props: RevealProps) {
  return <SectionReveal {...props} kind="lineup" />;
}
