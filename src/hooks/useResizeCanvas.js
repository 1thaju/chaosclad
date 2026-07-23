import { useEffect, useState, useCallback } from 'react';

const MAX_DPR = 2; // cap device pixel ratio — 3x on a 390px-wide phone
                    // buys no visible sharpness but costs real memory
                    // and fill-rate, especially mid-range Android GPUs.

/**
 * useResizeCanvas
 *
 * Keeps a <canvas> element's backing-store resolution in sync with its
 * CSS (layout) size and the device pixel ratio, so rendering stays
 * crisp on Retina/high-DPI screens without over-allocating pixels on
 * low-end devices.
 *
 * Uses a ResizeObserver (covers container resizes, orientation change,
 * and dynamic viewport changes on mobile browsers where the URL bar
 * shows/hides) rather than only a `window.resize` listener.
 *
 * Returns `{ width, height, dpr }` — the *CSS* pixel size the caller
 * should use for draw-rect math (the canvas element itself is scaled
 * internally via ctx.setTransform, kept out of this hook's concerns).
 */
export function useResizeCanvas(canvasRef, containerRef) {
  const [size, setSize] = useState({ width: 0, height: 0, dpr: 1 });

  const measure = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));

    // Backing store resolution (actual pixel buffer).
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      // Reset then scale so drawing code can work purely in CSS pixels.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setSize({ width, height, dpr });
  }, [canvasRef, containerRef]);

  useEffect(() => {
    measure();

    const container = containerRef.current;
    if (!container) return undefined;

    const resizeObserver = new ResizeObserver(() => measure());
    resizeObserver.observe(container);

    // Belt-and-braces: some mobile browsers fire orientationchange
    // without a corresponding ResizeObserver entry until layout
    // settles a tick later.
    const handleOrientationChange = () => {
      // Wait one frame for the viewport to actually finish resizing.
      requestAnimationFrame(measure);
    };
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, [measure, containerRef]);

  return size;
}
