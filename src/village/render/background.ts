import type { Camera } from '../world/types'
import type { View } from './camera'

/**
 * Far backdrop: soft pink afternoon sky, warm sun, two layered mountain
 * ranges and the distant forest line — visible through the transparent
 * 'backdrop' band at the top of the map (world rows 0-3). Cloudless in
 * all seasons since Phase 3.6.
 *
 * Covers the ENTIRE viewport: sky + scenery above the horizon, meadow
 * continuing past every map edge (left/right/bottom), so the landscape
 * always bleeds to the screen border — never an empty frame.
 *
 * Drawn in screen space (logical px), zoom-aware: parallax factor p
 * means a feature anchored at world X moves at p× the camera speed, so
 * distant layers drift slower than the world. Everything is axis-aligned
 * rects: crisp pixels, no AA.
 */

/** World y where the backdrop band ends (4 map rows). */
export const BAND_BOTTOM = 64

/** Meadow base — matches the world grass tile so edges blend seamlessly. */
const MEADOW = '#96c77e'
const MEADOW_DARK = '#8ab873'
const MEADOW_LIGHT = '#a3d18b'

function hash(n: number): number {
  let h = (n * 374761393) ^ 0x5bf03635
  h = (h ^ (h >>> 13)) * 1274126177
  return (h ^ (h >>> 16)) >>> 0
}

function fill(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** Pixel-perfect disc (no canvas arcs → no antialiasing). */
function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.fillStyle = color
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy))
    ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.round(half * 2 + 1), 1)
  }
}

/** Ridge height for a distant range at world-x. */
function ridge(wx: number, seed: number, base: number): number {
  return (
    base -
    Math.round(
      10 * Math.sin(wx * 0.013 + seed) +
        6 * Math.sin(wx * 0.031 + seed * 2.3) +
        3 * Math.sin(wx * 0.067 + seed * 0.7),
    )
  )
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  zoom: number,
  view: View,
  mapSize: { w: number; h: number },
): void {
  const bandH = Math.round((BAND_BOTTOM - camera.y) * zoom)

  /* --- Meadow: the ground continues past every map edge (world-anchored
     texture so it slides with the world, not the screen). --- */
  const meadowTop = Math.max(0, bandH)
  if (meadowTop < view.h) {
    fill(ctx, MEADOW, 0, meadowTop, view.w, view.h - meadowTop)
    drawMeadowSpecks(ctx, camera, zoom, view, meadowTop, mapSize)
  }

  if (bandH <= 0) return // world covers the viewport top

  /** Screen position of a feature anchored in the world at parallax p. */
  const sx = (worldX: number, p: number): number => (worldX - camera.x * p) * zoom
  const sy = (worldY: number, p: number): number => (worldY - camera.y * p) * zoom

  // --- Sky: soft pink afternoon ---
  const sky = ctx.createLinearGradient(0, 0, 0, bandH)
  sky.addColorStop(0, '#f0b7c7')
  sky.addColorStop(0.55, '#f8d5cd')
  sky.addColorStop(1, '#ffeeda')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, view.w, bandH)

  // --- Warm sun (parallax 0.1) ---
  const sunX = sx(368, 0.1)
  const sunY = sy(22, 0.1)
  const r = Math.max(3, Math.round(13 * zoom))
  disc(ctx, sunX, sunY, r + 3, 'rgba(255, 226, 170, 0.45)')
  disc(ctx, sunX, sunY, r, '#ffe9b0')
  disc(ctx, sunX, sunY, Math.max(2, r - 4), '#fff6d8')

  // --- Far mountains (parallax 0.25) — dusty rose, hazy ---
  drawRange(ctx, camera, zoom, view, 0.25, '#d9b6c9', '#ecd3dc', 42, 1.7, bandH)

  // --- Near mountains (parallax 0.45) — muted violet-blue ---
  drawRange(ctx, camera, zoom, view, 0.45, '#a9a4cd', '#c6c2e0', 52, 4.1, bandH)

  // --- Distant forest line at the band bottom (parallax 0.6) ---
  const baseY = bandH
  const step = Math.max(3, Math.round(7 * zoom))
  for (let x = -8; x < view.w + 8; x += step) {
    const wx = camera.x * 0.6 + x / zoom
    const h = Math.max(3, Math.round((10 + (hash(wx) % 8)) * zoom))
    fill(ctx, '#7aa86f', x, baseY - h, step + 2, h)
    fill(ctx, '#6a9a61', x + Math.round(step / 2), baseY - h + 2, step, h - 2)
  }
  fill(ctx, '#5d8b57', 0, baseY - Math.max(2, Math.round(3 * zoom)), view.w, Math.max(2, Math.round(3 * zoom)))
}

/**
 * Sparse grass specks on the meadow outside the map — anchored to world
 * coordinates (24 world-px grid) so they move with the ground, and only
 * drawn outside the map rect (the world layer paints over its interior).
 */
function drawMeadowSpecks(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  zoom: number,
  view: View,
  meadowTop: number,
  mapSize: { w: number; h: number },
): void {
  const cell = 24
  const top = camera.y + meadowTop / zoom
  const bottom = camera.y + view.h / zoom
  const left = camera.x
  const right = camera.x + view.w / zoom
  for (let wy = Math.floor(top / cell) * cell; wy < bottom; wy += cell) {
    for (let wx = Math.floor(left / cell) * cell; wx < right; wx += cell) {
      // Interior cells are covered by the world layer — skip them.
      if (wx >= 0 && wx < mapSize.w && wy >= 0 && wy < mapSize.h) continue
      const h = hash(wx * 31 + wy)
      if (h % 3 === 0) continue // keep it sparse
      const sx = Math.round((wx - camera.x) * zoom)
      const sy = Math.round((wy - camera.y) * zoom)
      const dot = Math.max(1, Math.round(2 * zoom))
      ctx.fillStyle = h % 2 === 0 ? MEADOW_DARK : MEADOW_LIGHT
      ctx.fillRect(sx, sy, dot, dot)
      if (h % 7 === 0) ctx.fillRect(sx + dot * 2, sy + dot, dot, dot)
    }
  }
}

function drawRange(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  zoom: number,
  view: View,
  parallax: number,
  color: string,
  capColor: string,
  base: number,
  seed: number,
  bandH: number,
): void {
  const sy = (worldY: number, p: number): number => (worldY - camera.y * p) * zoom
  const capH = Math.max(1, Math.round(3 * zoom))
  // Solid mass: fill from the ridge line down to the band bottom.
  ctx.fillStyle = color
  for (let x = 0; x < view.w; x++) {
    const worldX = camera.x * parallax + x / zoom
    const y = Math.round(sy(ridge(worldX, seed, base), parallax))
    if (y < bandH) ctx.fillRect(x, y, 1, bandH - y)
  }
  // Ridge highlight — light comes from the top-left.
  ctx.fillStyle = capColor
  for (let x = 0; x < view.w; x++) {
    const worldX = camera.x * parallax + x / zoom
    const y = Math.round(sy(ridge(worldX, seed, base), parallax))
    const yPrev = Math.round(sy(ridge(worldX - 1 / zoom, seed, base), parallax))
    if (y < bandH && y <= yPrev) ctx.fillRect(x, y, 1, Math.min(capH, bandH - y))
  }
}
