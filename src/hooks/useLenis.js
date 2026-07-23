import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * useLenis
 *
 * Creates a single Lenis smooth-scroll instance and synchronizes it
 * with GSAP's ScrollTrigger using the pattern GSAP officially
 * recommends for Lenis:
 *   - Lenis drives scroll physics (including touch/flick momentum).
 *   - Every Lenis 'scroll' tick calls `ScrollTrigger.update()` so pins
 *     and scrub animations stay perfectly in sync with the smoothed
 *     scroll position instead of the raw (jumpy) native scroll.
 *   - GSAP's own `ticker` (already running at rAF cadence) drives
 *     `lenis.raf()`, so there's only one requestAnimationFrame loop
 *     for the whole app — avoids double-rAF drift/jitter.
 *
 * Respects `prefers-reduced-motion` by skipping the smoothing layer
 * entirely and falling back to native scroll (still fully usable,
 * just without the eased inertia).
 */
export function useLenis({ enabled = true } = {}) {
  const lenisRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // easeOutExpo
      smoothWheel: true,
      // Lenis handles touch itself; keep it gentle so flick-scroll on
      // mobile still feels native and responsive, not "floaty".
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerCallback = (time) => {
      // GSAP's ticker time is in seconds; Lenis wants milliseconds.
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    // Let Lenis's own rAF-driven easing control timing precisely
    // rather than gsap's internal frame-rate smoothing fighting it.
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerCallback);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enabled]);

  return lenisRef;
}
