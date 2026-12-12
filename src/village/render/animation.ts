import type { WaterCell } from './atlas'
import type { View } from './camera'

/**
 * Ambient environmental animation: falling petals, drifting pollen motes
 * and water shimmer. All effects are deterministic and cheap (rects only).
 * When reduced motion is enabled everything renders in a static state.
 */

export interface Petal {
  x: number
  y: number
  vx: number
  vy: number
  size: 1 | 2
  sway: number
}

function seeded(n: number): number {
  let h = (n * 374761393 + 668265263) ^ 0x5bf03635
  h = (h ^ (h >>> 13)) * 1274126177
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function createPetals(view: View, count = 26): Petal[] {
  return Array.from({ length: count }, (_, i) => ({
    x: seeded(i * 3 + 1) * view.w,
    y: seeded(i * 3 + 2) * view.h,
    vx: -6 - seeded(i * 3 + 3) * 8,
    vy: 8 + seeded(i * 7 + 5) * 8,
    size: seeded(i * 11) > 0.6 ? 2 : 1,
    sway: seeded(i * 13) * Math.PI * 2,
  }))
}

/** Advances petal state; wraps around the viewport. */
export function updatePetals(petals: Petal[], dt: number, t: number, view: View): void {
  for (const p of petals) {
    p.x += p.vx * dt
    p.y += p.vy * dt + Math.sin(t * 2 + p.sway) * 6 * dt
    if (p.x < -4) p.x = view.w + 4
    if (p.y > view.h + 4) {
      p.y = -4
      p.x = (p.x + 137) % view.w
    }
  }
}

export function drawPetals(ctx: CanvasRenderingContext2D, petals: Petal[]): void {
  ctx.fillStyle = '#f4b9cb'
  for (const p of petals) {
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
  }
  ctx.fillStyle = '#fbdce6'
  for (let i = 0; i < petals.length; i += 3) {
    const p = petals[i]
    ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y), 1, 1)
  }
}

/**
 * Water shimmer: two-phase light dashes at deterministic positions per
 * tile, advancing with time. Drawn in world space (inside the camera
 * transform); only cells inside the visible view rect are touched.
 */
export function drawWaterShimmer(
  ctx: CanvasRenderingContext2D,
  waterCells: WaterCell[],
  t: number,
  view: { x0: number; y0: number; x1: number; y1: number },
): void {
  const phase = Math.floor(t * 1.5)
  ctx.fillStyle = '#b3e4f5'
  for (const cell of waterCells) {
    const wx = cell.tx * 16
    const wy = cell.ty * 16
    if (wx < view.x0 - 16 || wy < view.y0 - 16 || wx > view.x1 || wy > view.y1) continue
    const seed = (cell.tx * 73856093) ^ (cell.ty * 19349663)
    if ((seed + phase) % 3 !== 0) continue
    const ox = (seed >>> 5) % 8
    const oy = (seed >>> 9) % 12
    ctx.fillRect(wx + ox, wy + oy, 4, 1)
  }
}
