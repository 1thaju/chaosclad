/**
 * canvasUtils.js
 * Pure helper functions for the canvas renderer. Kept outside React so
 * they're trivially testable and allocate no closures per frame.
 */

/**
 * Computes source/destination rectangles to draw `img` into a canvas of
 * size (canvasWidth, canvasHeight) using "cover" behavior — fills the
 * canvas completely, crops overflow, and never distorts the image.
 * Equivalent to CSS `object-fit: cover; object-position: center;`.
 */
export function getCoverDrawRect(img, canvasWidth, canvasHeight) {
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = img.width;
  let sHeight = img.height;

  if (imgRatio > canvasRatio) {
    // Image is relatively wider than the canvas — crop left/right.
    sWidth = img.height * canvasRatio;
    sx = (img.width - sWidth) / 2;
  } else {
    // Image is relatively taller than the canvas — crop top/bottom.
    sHeight = img.width / canvasRatio;
    sy = (img.height - sHeight) / 2;
  }

  return {
    sx,
    sy,
    sWidth,
    sHeight,
    dx: 0,
    dy: 0,
    dWidth: canvasWidth,
    dHeight: canvasHeight,
  };
}

/**
 * Draws a single frame into the canvas context, clearing beforehand so
 * partially-transparent source frames never ghost/accumulate.
 * No-ops safely if the image isn't loaded yet (avoids throwing during
 * fast scroll-scrub when a frame hasn't arrived).
 */
export function drawFrameToCanvas(ctx, img, canvasWidth, canvasHeight) {
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const { sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight } = getCoverDrawRect(
    img,
    canvasWidth,
    canvasHeight
  );

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
}
