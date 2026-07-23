/**
 * frameManifest.js
 *
 * Uses Vite's `import.meta.glob` to statically discover every frame in
 * `assets/frames/desktop` and `assets/frames/mobile` at build time, so
 * Vite can fingerprint/hash and code-split them like any other asset.
 *
 * `eager: true` + `query: '?url'` gives us back the final resolved URL
 * string for each file synchronously (no dynamic import needed), which
 * is what our canvas <img> loader wants.
 */

// NOTE: glob paths must be string literals for Vite's static analysis.
const desktopModules = import.meta.glob('../assets/frames/desktop/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const mobileModules = import.meta.glob('../assets/frames/mobile/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/**
 * Turns a glob record ({ path: url }) into a URL array sorted by the
 * numeric suffix in the filename (frame_001.webp, frame_002.webp, ...)
 * so playback order is guaranteed regardless of filesystem ordering.
 */
function sortGlobToArray(globRecord) {
  return Object.entries(globRecord)
    .sort(([pathA], [pathB]) => {
      const numA = parseInt(pathA.match(/(\d+)(?=\.webp$)/)?.[0] ?? '0', 10);
      const numB = parseInt(pathB.match(/(\d+)(?=\.webp$)/)?.[0] ?? '0', 10);
      return numA - numB;
    })
    .map(([, url]) => url);
}

export const desktopFrameUrls = sortGlobToArray(desktopModules);
export const mobileFrameUrls = sortGlobToArray(mobileModules);

/**
 * Picks the right frame set for the current viewport. Mobile devices
 * get a smaller resolution sequence to cut memory + bandwidth.
 * Evaluated once per mount — see HeroCanvas for rationale.
 */
export function getFrameUrlsForViewport() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const urls = isMobile ? mobileFrameUrls : desktopFrameUrls;
  return urls.length > 0 ? urls : desktopFrameUrls;
}
