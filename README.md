# Scroll Scrub Hero

An Apple/Nike-style scroll-scrubbed image-sequence hero, built with React + Vite,
GSAP ScrollTrigger, and Lenis. The uploaded MP4 has already been converted into two
optimized WebP frame sequences (desktop + mobile) checked into this project.

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
```

```bash
npm run build      # production build → dist/
npm run preview    # serve the production build locally
```

Requires Node 18+.

## How the video was converted

The source MP4 (1280×720, 24fps, ~10s) was extracted to two WebP sequences with
`ffmpeg`, sampled down to 15fps (150 frames) — enough for a buttery scrub without
shipping 240 near-duplicate frames:

```bash
# Desktop set — 1280x720
ffmpeg -i source.mp4 -vf "fps=15,scale=1280:720:flags=lanczos" \
  -c:v libwebp -lossless 0 -q:v 80 -compression_level 4 -f image2 \
  src/assets/frames/desktop/frame_%03d.webp

# Mobile set — 640x360 (smaller payload for phones)
ffmpeg -i source.mp4 -vf "fps=15,scale=640:360:flags=lanczos" \
  -c:v libwebp -lossless 0 -q:v 75 -compression_level 4 -f image2 \
  src/assets/frames/mobile/frame_%03d.webp
```

Total payload: ~3.8 MB desktop / ~1.6 MB mobile across 150 frames — small enough to
stream in the background while the priority batch (10 frames) unblocks first paint.

To regenerate for a different source video, drop it in and rerun the two commands
above, adjusting `fps=` (frame count/scrub granularity), `scale=` (resolution), and
`-q:v` (quality vs. file size) to taste.

## Architecture

```
src/
  components/
    HeroCanvas.jsx        # pinned canvas scroll-scrub — the core piece
    HeroCanvas.css
    NextSection.jsx        # example content the page unpins into
  hooks/
    useImageSequence.js    # progressive WebP loader w/ priority preload + cache
    useLenis.js             # Lenis + GSAP ticker + ScrollTrigger sync
    useResizeCanvas.js      # DPR-aware responsive canvas sizing
    useReducedMotion.js     # live prefers-reduced-motion tracking
  utils/
    canvasUtils.js          # cover-fit draw math (no distortion, any aspect ratio)
    frameManifest.js        # Vite import.meta.glob → sorted frame URL arrays
    posterPlaceholder.js    # tiny inline base64 LQIP (no white flash on load)
  assets/frames/
    desktop/frame_001.webp … frame_150.webp
    mobile/frame_001.webp … frame_150.webp
  App.jsx / App.css
  main.jsx / index.css
```

### How the scrub works

1. `useLenis` (called once in `App`) creates a single Lenis instance, feeds it off
   GSAP's `ticker` (one shared rAF loop for the whole app), and forwards every
   Lenis scroll tick into `ScrollTrigger.update()` — this is the officially
   recommended Lenis↔ScrollTrigger wiring, and it's what makes the scrub feel
   physically smooth instead of stepping on native scroll.
2. `HeroCanvas` picks a frame set (`frameManifest.getFrameUrlsForViewport`) once on
   mount based on viewport width, then hands the URL list to `useImageSequence`.
3. `useImageSequence` preloads a small priority batch (10 evenly-spaced frames,
   always including frame 0) so first paint is instant, flips `isReady`, then
   streams the remaining ~140 frames in the background with bounded concurrency.
   Loaded `<img>` elements live in a **ref**, not React state — the canvas reads
   directly from it on every scroll tick, so streaming frames in never triggers a
   re-render or jank.
4. Once ready, a `ScrollTrigger.create({ pin: true, scrub: true, ... })` pins the
   hero for 3 viewport-heights of scroll. Its `onUpdate` maps scroll progress →
   frame index → `drawFrame(index)`, which only touches the canvas when the
   *rounded* frame index actually changes (no redundant `drawImage` calls).
5. If a frame the scrubber wants isn't loaded yet, `findNearestLoadedFrame` walks
   outward to the closest already-loaded frame instead of leaving the canvas
   blank — so fast flick-scrolling on a slow connection never flashes white.
6. After the pinned scroll distance is exhausted, ScrollTrigger unpins on its own
   and the page flows into `NextSection` like any normal document.

### Responsiveness & mobile

- `useResizeCanvas` uses a `ResizeObserver` (plus an `orientationchange` listener
  for browsers that fire it a frame before layout settles) to keep the canvas's
  backing-store resolution matched to its CSS size × device pixel ratio, capped at
  2x DPR — sharp on Retina/flagship phones without over-allocating pixels on
  mid-range Android GPUs.
- `getCoverDrawRect` in `canvasUtils.js` implements `object-fit: cover` math by
  hand for the canvas, so both landscape and portrait sources fill the frame
  without stretching, on any viewport shape.
- The mobile frame set is half-resolution and roughly half the file size of the
  desktop set.
- `prefers-reduced-motion: reduce` skips the canvas/pin/scrub entirely and shows a
  single static frame instead — tracked live via `useReducedMotion`, so it also
  reacts if the user changes the OS setting mid-session.
- `contain: layout paint` on the hero section and disabling native
  `scroll-behavior` while Lenis is active (`html.lenis-smooth`) prevent the pin
  from ever introducing horizontal scroll or layout shift.

### Performance & cleanup

- One shared rAF loop (GSAP's ticker drives both ScrollTrigger and Lenis) — no
  competing animation loops.
- The `<img>` element cache in `useImageSequence` is module-scoped, so React 18
  StrictMode's double-invoked effects (dev only) don't double-fetch, and
  navigating away/back doesn't re-download frames already in memory.
- `ScrollTrigger` instances and Lenis are both destroyed in `useEffect` cleanup
  functions; `useImageSequence`'s background loader checks a `cancelled` flag so
  it stops scheduling new image loads immediately on unmount.
- Canvas redraws are diffed against the last-drawn frame index — scrubbing back
  and forth over the same frame does zero extra `drawImage` work.

## Extending

- **Swap the source video**: replace the two `ffmpeg` commands above and rerun —
  `frameManifest.js` auto-discovers whatever's in `assets/frames/*` via
  `import.meta.glob`, no code changes needed as long as filenames stay
  `frame_NNN.webp`.
- **Multiple pinned sections**: duplicate `HeroCanvas.jsx` as a new component with
  its own frame folder and `ScrollTrigger.create` call; `useLenis` only needs to
  run once at the app root and every ScrollTrigger instance will sync to it
  automatically.
- **Add a loading percentage UI**: `useImageSequence` already exposes
  `loadedCount` / `totalCount` (throttled to avoid excess re-renders) — the
  current progress bar in `HeroCanvas.css` can be swapped for a numeric readout.
