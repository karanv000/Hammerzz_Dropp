'use client';

import Image from 'next/image';
import { AnimatePresence, LazyMotion, domAnimation, m, useAnimate, useIsPresent, useReducedMotion } from 'motion/react';
import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { ClubPhoto } from '@/lib/content/club-media';
import { SectionReveal } from './index';
import styles from './gallery-viewer.module.css';

const slideMotion = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 24 }),
  visible: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -24 }),
};

function GallerySlide({ photo, direction, reduced }: { photo: ClubPhoto; direction: number; reduced: boolean }) {
  const present = useIsPresent();
  return <m.div
    className={styles.slide}
    aria-hidden={!present}
    custom={direction}
    variants={slideMotion}
    initial={reduced || direction === 0 ? false : 'enter'}
    animate="visible"
    exit={reduced ? undefined : 'exit'}
    transition={{ duration: reduced ? 0 : 0.22, ease: [0.2, 0.72, 0.28, 1] }}
  >
    <Image src={photo.src} alt={photo.alt} width={1080} height={720} loading="eager" unoptimized />
  </m.div>;
}

type Selection = { index: number; direction: -1 | 0 | 1 };

export function GalleryViewer({ photos, children, className }: { photos: readonly ClubPhoto[]; children: ReactNode; className: string }) {
  const [dialog, animate] = useAnimate<HTMLDialogElement>();
  const frame = useRef<HTMLDivElement>(null);
  const travelingPhoto = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLAnchorElement>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [source, setSource] = useState<DOMRect | null>(null);
  const titleId = useId();
  const reduced = Boolean(useReducedMotion());
  const photo = selection && photos[selection.index];
  const opening = source !== null && !reduced;

  useLayoutEffect(() => {
    if (!opening || !source || !frame.current || !travelingPhoto.current) return;
    const destination = frame.current.getBoundingClientRect();
    // The viewer contains the 3:2 photo within its height limit on shorter screens.
    const width = Math.min(destination.width, destination.height * 1.5);
    const height = width / 1.5;
    const movement = animate(travelingPhoto.current, {
      x: destination.left + (destination.width - width) / 2 - source.left,
      y: destination.top + (destination.height - height) / 2 - source.top,
      scale: width / source.width,
    }, { duration: 0.42, ease: [0.2, 0.74, 0.25, 1] });

    void movement.then(() => setSource(current => current === source ? null : current));
    return () => { movement.stop(); };
  }, [animate, opening, source]);

  function openPhoto(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-gallery-index]');
    const nativeDialog = dialog.current;
    if (!link || !nativeDialog || nativeDialog.open || typeof nativeDialog.showModal !== 'function') return;
    const index = Number(link.dataset.galleryIndex);
    if (!photos[index]) return;

    event.preventDefault();
    opener.current = link;
    const thumbnail = link.getBoundingClientRect();
    setSource(!reduced && thumbnail.width > 0 && thumbnail.height > 0 ? thumbnail : null);
    setSelection({ index, direction: 0 });
    nativeDialog.showModal();
  }

  function advance(direction: -1 | 1) {
    setSource(null);
    setSelection(previous => previous && {
      index: (previous.index + direction + photos.length) % photos.length,
      direction,
    });
  }

  function closePhoto() {
    setSource(null);
    setSelection(null);
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }

  return <>
    <div onClick={openPhoto}>
      <SectionReveal className={className}>{children}</SectionReveal>
    </div>
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      data-gallery-viewer
      onClose={closePhoto}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        advance(event.key === 'ArrowLeft' ? -1 : 1);
      }}
    >
      <div className={styles.panel}>
        <div className={styles.bar}>
          <h2 id={titleId}>Dance floor photos</h2>
          <button type="button" className={styles.control} onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <div className={styles.frame} ref={frame} data-photo-opening={opening}>
          <LazyMotion features={domAnimation} strict>
            <AnimatePresence initial={false} custom={selection?.direction ?? 0}>
              {selection && photo && <GallerySlide key={photo.src} photo={photo} direction={selection.direction} reduced={reduced} />}
            </AnimatePresence>
          </LazyMotion>
        </div>
        <div className={styles.bar}>
          <p className={styles.caption} aria-live="polite">
            {selection && photo && <>{photo.caption} <span>{selection.index + 1} / {photos.length}</span></>}
          </p>
          <div className={styles.navigation}>
            <button type="button" className={styles.control} onClick={() => advance(-1)}>Previous</button>
            <button type="button" className={styles.control} onClick={() => advance(1)}>Next</button>
          </div>
        </div>
      </div>
      {opening && source && photo && <div
        className={styles.travelingPhoto}
        data-traveling-photo
        ref={travelingPhoto}
        aria-hidden="true"
        style={{ top: source.top, left: source.left, width: source.width, height: source.height }}
      >
        <Image src={photo.src} alt="" width={1080} height={720} loading="eager" unoptimized />
      </div>}
    </dialog>
  </>;
}
