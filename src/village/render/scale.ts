/**
 * Viewport metrics for the full-bleed village canvas.
 *
 * The canvas always covers the entire viewport (no letterboxing): the
 * logical drawing frame tracks the CSS aspect ratio, keeping a constant
 * pixel-art density (≈270 logical px on the short side). The backing
 * store matches CSS pixels × DPR, and `image-rendering: pixelated` +
 * disabled smoothing keep the art crisp at any scale.
 */

/** Logical px on the short side of the viewport — art density anchor. */
export const LOGICAL_SHORT_SIDE = 270

/** DPR cap: beyond 2× the extra backing pixels cost more than they show. */
export const MAX_DPR = 2

export interface ViewportMetrics {
  /** CSS pixels of the canvas (== viewport). */
  cssW: number
  cssH: number
  /** Logical drawing frame — same aspect ratio as the CSS viewport. */
  viewW: number
  viewH: number
  /** Backing store size in device pixels. */
  backingW: number
  backingH: number
  /** Device px per logical px (used as the base canvas transform). */
  deviceScale: number
}

const DEFAULT: ViewportMetrics = {
  cssW: 480,
  cssH: 270,
  viewW: 480,
  viewH: 270,
  backingW: 480,
  backingH: 270,
  deviceScale: 1,
}

export function viewportMetrics(cssW: number, cssH: number, dpr = 1): ViewportMetrics {
  if (!(cssW > 0) || !(cssH > 0)) return DEFAULT

  // CSS px per logical px: constant art density, aspect follows the viewport.
  const pixelScale = Math.max(0.25, Math.min(cssW, cssH) / LOGICAL_SHORT_SIDE)
  const viewW = cssW / pixelScale
  const viewH = cssH / pixelScale

  const dprCapped = Math.min(Math.max(dpr, 1), MAX_DPR)
  const backingW = Math.max(1, Math.round(cssW * dprCapped))
  const backingH = Math.max(1, Math.round(cssH * dprCapped))

  return {
    cssW,
    cssH,
    viewW,
    viewH,
    backingW,
    backingH,
    deviceScale: backingW / viewW,
  }
}
