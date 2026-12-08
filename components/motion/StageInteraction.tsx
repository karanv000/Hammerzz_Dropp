'use client';

import { LazyMotion, domAnimation, m, useMotionValue, useSpring } from 'motion/react';
import { useEffect, useRef } from 'react';
import styles from './stage-interaction.module.css';

const fineMouse = '(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)';
const actionSelector = 'a, button, summary, label, input, select, textarea, [role="button"], [contenteditable]';

export function PointerHalo() {
  const halo = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const followX = useSpring(x, { stiffness: 340, damping: 32, mass: .42 });
  const followY = useSpring(y, { stiffness: 340, damping: 32, mass: .42 });

  useEffect(() => {
    const pointer = halo.current;
    if (!pointer) return;
    const enabled = window.matchMedia(fineMouse);
    const hide = () => { pointer.dataset.visible = 'false'; };
    hide();
    function move(event: PointerEvent) {
      if (!pointer || !enabled.matches || event.pointerType !== 'mouse') return;
      if (!(event.target instanceof Element) || event.target.closest('input, select, textarea, [contenteditable], dialog, [data-nav-island]')) {
        hide();
        return;
      }
      if (pointer.dataset.visible !== 'true') {
        x.jump(event.clientX);
        y.jump(event.clientY);
        followX.jump(event.clientX);
        followY.jump(event.clientY);
        pointer.dataset.visible = 'true';
      } else {
        x.set(event.clientX);
        y.set(event.clientY);
      }
      const mode = event.target.closest(actionSelector) ? 'action' : 'ambient';
      if (pointer.dataset.pointerMode !== mode) pointer.dataset.pointerMode = mode;
    }
    const leave = (event: PointerEvent) => { if (!event.relatedTarget) hide(); };
    const cancelTouch = (event: PointerEvent) => { if (event.pointerType !== 'mouse') hide(); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerout', leave, { passive: true });
    window.addEventListener('pointerdown', cancelTouch, { passive: true });
    window.addEventListener('blur', hide);
    enabled.addEventListener('change', hide);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerout', leave);
      window.removeEventListener('pointerdown', cancelTouch);
      window.removeEventListener('blur', hide);
      enabled.removeEventListener('change', hide);
    };
  }, [x, y, followX, followY]);

  return <LazyMotion features={domAnimation} strict>
    <m.div className={styles.pointer} ref={halo} style={{ x: followX, y: followY }}
      data-pointer-halo aria-hidden="true">
      <span className={styles.ring} />
    </m.div>
  </LazyMotion>;
}

export function StageSpotlight() {
  const effects = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lagX = useSpring(x, { stiffness: 155, damping: 26, mass: .5 });
  const lagY = useSpring(y, { stiffness: 155, damping: 26, mass: .5 });

  useEffect(() => {
    const layer = effects.current;
    const pulse = flash.current;
    const stage = layer?.parentElement;
    if (!layer || !stage || !pulse) return;
    layer.dataset.lit = 'false';
    const hasMouse = window.matchMedia(fineMouse);
    const allowMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let pending = 0;
    let feedback: Animation | undefined;
    let contact: { id: number; x: number; y: number } | undefined;

    function move(event: PointerEvent) {
      if (!stage || !layer || !hasMouse.matches || event.pointerType !== 'mouse') return;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        const bounds = stage.getBoundingClientRect();
        const atX = event.clientX - bounds.left;
        const atY = event.clientY - bounds.top;
        if (layer.dataset.lit !== 'true') {
          x.jump(atX);
          y.jump(atY);
          lagX.jump(atX);
          lagY.jump(atY);
          layer.dataset.lit = 'true';
        } else {
          x.set(atX);
          y.set(atY);
        }
        stage.style.setProperty('--rig-pan-x', `${(atX / bounds.width - .5) * 30}px`);
        stage.style.setProperty('--rig-pan-y', `${(atY / bounds.height - .5) * 20}px`);
      });
    }

    function clear() {
      cancelAnimationFrame(pending);
      if (layer) layer.dataset.lit = 'false';
      stage?.style.removeProperty('--rig-pan-x');
      stage?.style.removeProperty('--rig-pan-y');
    }

    function start(event: PointerEvent) {
      if (event.pointerType !== 'touch' || !allowMotion.matches ||
          !(event.target instanceof Element) || event.target.closest(actionSelector)) return;
      contact = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }

    function end(event: PointerEvent) {
      if (!contact || !pulse || !stage || contact.id !== event.pointerId) return;
      const distance = Math.hypot(contact.x - event.clientX, contact.y - event.clientY);
      contact = undefined;
      if (distance > 13 || !allowMotion.matches) return;
      const bounds = stage.getBoundingClientRect();
      pulse.style.left = `${event.clientX - bounds.left}px`;
      pulse.style.top = `${event.clientY - bounds.top}px`;
      feedback?.cancel();
      feedback = pulse.animate([
        { opacity: .72, transform: 'translate(-50%, -50%) scale(.38)' },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(1.55)' },
      ], { duration: 680, easing: 'cubic-bezier(.16, .7, .25, 1)' });
    }

    const cancelTap = () => { contact = undefined; };
    stage.addEventListener('pointermove', move, { passive: true });
    stage.addEventListener('pointerleave', clear);
    stage.addEventListener('pointerdown', start, { passive: true });
    stage.addEventListener('pointerup', end, { passive: true });
    stage.addEventListener('pointercancel', cancelTap);
    hasMouse.addEventListener('change', clear);
    return () => {
      clear();
      feedback?.cancel();
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', clear);
      stage.removeEventListener('pointerdown', start);
      stage.removeEventListener('pointerup', end);
      stage.removeEventListener('pointercancel', cancelTap);
      hasMouse.removeEventListener('change', clear);
    };
  }, [x, y, lagX, lagY]);

  return <div className={styles.stageEffects} ref={effects} data-stage-effects aria-hidden="true">
    <LazyMotion features={domAnimation} strict>
      <m.div className={styles.spotPosition} style={{ x: lagX, y: lagY }} data-stage-spotlight>
        <span className={styles.spot} />
      </m.div>
    </LazyMotion>
    <span className={styles.pulse} ref={flash} data-stage-pulse />
  </div>;
}
