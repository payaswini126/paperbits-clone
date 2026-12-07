import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { flushSync } from 'react-dom';

/** View-transition promises reject when a transition is skipped (e.g. the viewport resizes); that is harmless. */
const quiet = (t: unknown) => { const v = t as { ready?: Promise<unknown>; finished?: Promise<unknown>; updateCallbackDone?: Promise<unknown> } | undefined; v?.ready?.catch(() => {}); v?.finished?.catch(() => {}); v?.updateCallbackDone?.catch(() => {}); };

export const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lenis smooth scrolling for long marketing pages (skipped for reduced motion). */
export function useLenis(enabled = true) {
  useEffect(() => {
    if (!enabled || prefersReduced()) return;
    const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, [enabled]);
}

/** Adds .is-in to every [data-reveal] element once it scrolls into view (fade + rise + blur via CSS). */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)'));
    if (prefersReduced() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function useCountUp(target: number, ms = 1400) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(prefersReduced() ? target : 0);
  useEffect(() => {
    const el = ref.current; if (!el || prefersReduced()) { setVal(target); return; }
    let raf = 0;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return; io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / ms); setVal(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target, ms]);
  return { ref, val };
}

/** Pointer-follow "magnetic" pull for buttons. */
export function magnetic(e: React.PointerEvent<HTMLElement>) {
  if (prefersReduced() || e.pointerType !== 'mouse') return;
  const el = e.currentTarget; const r = el.getBoundingClientRect();
  el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
}
export function unmagnet(e: React.PointerEvent<HTMLElement>) { e.currentTarget.style.transform = ''; }

/** Tilt a card toward the cursor. */
export function tilt(e: React.PointerEvent<HTMLElement>) {
  if (prefersReduced() || e.pointerType !== 'mouse') return;
  const el = e.currentTarget; const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-6px)`;
}
export function untilt(e: React.PointerEvent<HTMLElement>) { e.currentTarget.style.transform = ''; }

/** Run a DOM update inside a View Transition when the browser supports it. */
export function withTransition(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !prefersReduced()) quiet(doc.startViewTransition(() => flushSync(update))); else update();
}
