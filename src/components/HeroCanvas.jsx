import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { useImageSequence } from '../hooks/useImageSequence.js';
import { useResizeCanvas } from '../hooks/useResizeCanvas.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { getFrameUrlsForViewport } from '../utils/frameManifest.js';
import { drawFrameToCanvas } from '../utils/canvasUtils.js';
import { posterPlaceholder } from '../utils/posterPlaceholder.js';
import './HeroCanvas.css';

gsap.registerPlugin(ScrollTrigger);

// How many viewport-heights of scroll the scrub covers. Higher = the
// user has to scroll further to get through the whole sequence, which
// reads as a slower/more "cinematic" scrub; lower = snappier.
const SCROLL_DISTANCE_VH = 300;

/**
 * HeroCanvas
 *
 * Pins itself for `SCROLL_DISTANCE_VH` of scroll and scrubs through an
 * image sequence on a <canvas>, driven entirely by scroll progress
 * (via GSAP ScrollTrigger, synced to Lenis by the parent — see
 * useLenis). Once the sequence finishes, ScrollTrigger unpins and the
 * page continues normally into the next section.
 */
export default function HeroCanvas() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const lastDrawnFrameRef = useRef(-1);
  const scrollTriggerRef = useRef(null);
  const introOverlayRef = useRef(null);

  const prefersReducedMotion = useReducedMotion();

  // Resolved once per mount: picks the desktop or mobile-resolution
  // frame set based on viewport width at load time.
  const [frameUrls] = useState(() => getFrameUrlsForViewport());

  const { imagesRef, isReady, loadedCount, totalCount } = useImageSequence(frameUrls, {
    priorityCount: 10,
    concurrency: 6,
  });

  const { width, height, dpr } = useResizeCanvas(canvasRef, containerRef);

  // Mirrored into a ref so `drawFrame` and the ScrollTrigger effect
  // below can read the latest size without depending on it — that
  // keeps the ScrollTrigger instance stable across resizes instead of
  // being torn down and recreated (which would jump scroll position).
  const sizeRef = useRef({ width: 0, height: 0 });
  useEffect(() => {
    sizeRef.current = { width, height };
  }, [width, height]);

  /** Finds the closest already-loaded frame to `index` (search outward)
   * so a scrub over not-yet-loaded frames shows the nearest available
   * image instead of a blank/flashing canvas. */
  const findNearestLoadedFrame = useMemo(
    () => (index) => {
      const images = imagesRef.current;
      if (images[index]) return images[index];
      for (let offset = 1; offset < images.length; offset += 1) {
        if (images[index - offset]) return images[index - offset];
        if (images[index + offset]) return images[index + offset];
      }
      return null;
    },
    [imagesRef]
  );

  const drawFrame = useMemo(
    () => (index) => {
      const canvas = canvasRef.current;
      const { width: w, height: h } = sizeRef.current;
      if (!canvas || w === 0 || h === 0) return;
      const ctx = canvas.getContext('2d');
      const img = findNearestLoadedFrame(index);
      if (!img) return;
      drawFrameToCanvas(ctx, img, w, h);
    },
    [findNearestLoadedFrame]
  );

  // Redraw the current frame whenever canvas dimensions change (e.g.
  // resize/orientation change) even if the frame index itself hasn't.
  useEffect(() => {
    if (!isReady) return;
    const frameToShow = Math.max(lastDrawnFrameRef.current, 0);
    drawFrame(frameToShow);
  }, [width, height, dpr, isReady, drawFrame]);

  // Paint frame 0 the instant it's available, before ScrollTrigger
  // even exists, so there's content immediately on load.
  useEffect(() => {
    if (isReady) {
      drawFrame(0);
      lastDrawnFrameRef.current = 0;
    }
  }, [isReady, drawFrame]);

  // --- ScrollTrigger pin + scrub setup ---
  useEffect(() => {
    if (!isReady || totalCount === 0) return undefined;
    if (prefersReducedMotion) return undefined; // static fallback instead — see render below

    const container = containerRef.current;
    if (!container) return undefined;

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      // Function form: ScrollTrigger re-evaluates this on every
      // refresh (including its own automatic resize handling), so
      // rotating a phone or resizing the window keeps the scrub
      // distance correct instead of freezing the value from mount.
      end: () => `+=${window.innerHeight * (SCROLL_DISTANCE_VH / 100)}`,
      pin: true,
      pinSpacing: true,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const frameIndex = Math.round(self.progress * (totalCount - 1));
        if (frameIndex !== lastDrawnFrameRef.current) {
          lastDrawnFrameRef.current = frameIndex;
          drawFrame(frameIndex);
        }
      },
    });

    scrollTriggerRef.current = trigger;

    // Layout may have shifted while frames were streaming in (fonts,
    // images above the fold, etc.) — resync pin measurements now that
    // we know the real content height.
    ScrollTrigger.refresh();

    return () => {
      trigger.kill();
      scrollTriggerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, totalCount, prefersReducedMotion, drawFrame]);

  useEffect(() => {
    if (!isReady || prefersReducedMotion) return undefined;
    const overlay = introOverlayRef.current;
    const container = containerRef.current;
    if (!overlay || !container) return undefined;

    const tween = gsap.to(overlay, {
      opacity: 0,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: container,
        start: 'top top',
        end: '+=100',
        scrub: true,
      },
    });

    return () => {
      tween.kill();
      if (tween.scrollTrigger) tween.scrollTrigger.kill();
    };
  }, [isReady, prefersReducedMotion]);

  const loadProgress = totalCount > 0 ? loadedCount / totalCount : 0;

  return (
    <section
      ref={containerRef}
      className="hero-canvas-section"
      aria-label="Cinematic scroll animation"
    >
      {/* LQIP placeholder — always present, canvas fades in over it. */}
      <img
        src={posterPlaceholder}
        alt=""
        aria-hidden="true"
        className="hero-canvas-poster"
      />

      {prefersReducedMotion ? (
        // Reduced-motion fallback: show a single static frame, no
        // pinning, no scrubbing — the animation is simply skipped.
        <img
          src={frameUrls[Math.floor(frameUrls.length / 2)]}
          alt="Scene preview"
          className="hero-canvas-static-fallback"
        />
      ) : (
        <canvas
          ref={canvasRef}
          className={`hero-canvas ${isReady ? 'is-ready' : ''}`}
          role="img"
          aria-label="Scroll-driven cinematic animation"
        />
      )}

      <div className="hero-canvas-intro" ref={introOverlayRef}>
        <div className="hero-canvas-intro__backdrop" aria-hidden="true" />
        <h1 className="hero-canvas-intro__title">CHAOSCLAD</h1>
      </div>

      {!isReady && (
        <div className="hero-canvas-loader" role="status" aria-live="polite">
          <div
            className="hero-canvas-loader-bar"
            style={{ transform: `scaleX(${Math.max(loadProgress, 0.08)})` }}
          />
        </div>
      )}
    </section>
  );
}
