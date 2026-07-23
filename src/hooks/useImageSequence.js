import { useEffect, useRef, useState } from 'react';

/**
 * Module-level cache shared across hook instances/remounts.
 * Keeps decoded <img> elements alive for the whole session so:
 *  - React 18 StrictMode's double-invoked effects don't double-fetch.
 *  - Navigating away and back to the hero doesn't re-download frames.
 * Keyed by the frame URL (which is content-hashed by Vite, so it's
 * inherently cache-safe).
 */
const imageCache = new Map();

function loadImage(url) {
  if (imageCache.has(url)) {
    const cached = imageCache.get(url);
    // Already loaded (or in-flight) — reuse the same element/promise.
    return cached.promise ? cached.promise : Promise.resolve(cached.img);
  }

  const img = new Image();
  img.decoding = 'async';
  const promise = new Promise((resolve) => {
    img.onload = () => {
      imageCache.set(url, { img }); // replace in-flight entry with resolved one
      resolve(img);
    };
    img.onerror = () => {
      // Resolve (don't reject) so a single bad frame never halts the
      // whole sequence — the renderer just skips drawing it.
      imageCache.set(url, { img });
      resolve(img);
    };
  });
  imageCache.set(url, { img, promise });
  img.src = url;
  return promise;
}

/**
 * useImageSequence
 *
 * Loads an ordered list of frame URLs for canvas playback:
 *   1. A small "priority" batch (enough for an instant first paint)
 *      loads first and flips `isReady` as soon as it resolves.
 *   2. The remaining frames stream in afterward with bounded
 *      concurrency, never blocking the main thread or the initial
 *      render.
 *
 * Loaded <img> elements are written into `imagesRef.current` (a plain
 * array, index-aligned with `urls`) rather than React state, because
 * the canvas renderer reads frames on every ScrollTrigger tick — that
 * must NOT go through React's render cycle or scrubbing would jank.
 * `loadedCount` is exposed only for optional UI (progress indicator)
 * and is updated in small throttled batches.
 */
export function useImageSequence(urls, { priorityCount = 10, concurrency = 6 } = {}) {
  const imagesRef = useRef([]);
  const [isReady, setIsReady] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);

  useEffect(() => {
    if (!urls || urls.length === 0) return undefined;

    let cancelled = false;
    imagesRef.current = new Array(urls.length);
    setIsReady(false);
    setLoadedCount(0);

    let loadedSoFar = 0;
    // Batch React state updates so progressive background loading of
    // 100+ frames doesn't trigger 100+ re-renders.
    const reportProgress = () => {
      loadedSoFar += 1;
      if (!cancelled && (loadedSoFar % 8 === 0 || loadedSoFar === urls.length)) {
        setLoadedCount(loadedSoFar);
      }
    };

    async function run() {
      // --- Phase 1: priority frames, enough for an instant first paint ---
      const priorityIndices = [];
      const step = Math.max(1, Math.floor(urls.length / priorityCount));
      for (let i = 0; i < urls.length && priorityIndices.length < priorityCount; i += step) {
        priorityIndices.push(i);
      }
      // Always guarantee the very first frame is included (it's what
      // paints before any scroll happens).
      if (!priorityIndices.includes(0)) priorityIndices.unshift(0);

      await Promise.all(
        priorityIndices.map(async (i) => {
          const img = await loadImage(urls[i]);
          if (cancelled) return;
          imagesRef.current[i] = img;
          reportProgress();
        })
      );

      if (cancelled) return;
      setIsReady(true);

      // --- Phase 2: stream the rest in the background, bounded concurrency ---
      const remaining = urls
        .map((_, i) => i)
        .filter((i) => !imagesRef.current[i]);

      let cursor = 0;
      async function worker() {
        while (cursor < remaining.length) {
          if (cancelled) return;
          const idx = remaining[cursor];
          cursor += 1;
          const img = await loadImage(urls[idx]);
          if (cancelled) return;
          imagesRef.current[idx] = img;
          reportProgress();
        }
      }

      const workers = Array.from({ length: Math.min(concurrency, remaining.length) }, worker);
      await Promise.all(workers);
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [urls, priorityCount, concurrency]);

  return { imagesRef, isReady, loadedCount, totalCount: urls?.length ?? 0 };
}
