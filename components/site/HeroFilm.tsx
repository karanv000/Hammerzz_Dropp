'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { ParallaxMedia } from '@/components/motion';
import styles from './editorial.module.css';

const narrowScreen = '(max-width: 650px)';
const allowMotion = '(prefers-reduced-motion: no-preference)';
const asset = (cut: 'wide' | 'tall', extension: 'mp4' | 'webp') => `/club/hero-floor-${cut}-v2.${extension}`;

export function HeroFilm() {
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = player.current;
    if (!video) return;
    const narrow = matchMedia(narrowScreen);
    const motion = matchMedia(allowMotion);
    let visible = true;

    function sync() {
      if (!video) return;
      if (!visible || document.hidden || !motion.matches) {
        video.pause();
      } else if (video.paused) {
        // A browser can require a gesture even for silent background video.
        void video.play().catch(() => {});
      }
    }
    function reselect() {
      video?.load();
      sync();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    narrow.addEventListener('change', reselect);
    motion.addEventListener('change', reselect);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('pointerup', sync);
    return () => {
      observer.disconnect();
      narrow.removeEventListener('change', reselect);
      motion.removeEventListener('change', reselect);
      document.removeEventListener('visibilitychange', sync);
      document.removeEventListener('pointerup', sync);
    };
  }, []);

  return <ParallaxMedia mode="hero" className={styles.heroBackdrop}>
    <picture className={styles.filmPoster}>
      <source media={narrowScreen} srcSet={asset('tall', 'webp')} />
      <Image src={asset('wide', 'webp')} alt="" width={1600} height={900} unoptimized loading="eager" fetchPriority="high" />
    </picture>
    <video id="hero-film" className={styles.film} ref={player} autoPlay muted playsInline loop
      disablePictureInPicture aria-hidden="true">
      <source media={`${allowMotion} and ${narrowScreen}`} src={asset('tall', 'mp4')} type="video/mp4" />
      <source media={allowMotion} src={asset('wide', 'mp4')} type="video/mp4" />
    </video>
    <span className={styles.filmWash} data-film-wash />
  </ParallaxMedia>;
}
