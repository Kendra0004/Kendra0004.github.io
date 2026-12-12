/**
 * Lantern festival pool (pure): a fixed-size pool of paper lanterns
 * that rise, sway and fade. No React, no three.js — `now` and `dt`
 * are always passed in, so the whole lifecycle is unit-testable and
 * the frame loop allocates nothing.
 */

export interface Lantern {
  active: boolean
  /** Spawn anchor (world units) — the tap point on the sky dome. */
  x: number
  y: number
  z: number
  /** Absolute spawn time (ms) — drives lifetime and fade. */
  born: number
  /** Per-lantern phase offset so lanterns never sway in lockstep. */
  sway: number
}

/** Hard cap — keeps a festival tap-spam cheap on mobile GPUs. */
export const LANTERN_POOL_SIZE = 20
/** Total lifetime from spawn to gone (ms) — long enough for a
 *  lantern to drift well up the sky before it fades. */
export const LANTERN_LIFE_MS = 12000
/** Fade-out starts this long before expiry (ms). */
export const LANTERN_FADE_MS = 2500
/** Rise speed (world units/second). */
export const LANTERN_RISE = 1.1

export function createLanternPool(size: number = LANTERN_POOL_SIZE): Lantern[] {
  return Array.from({ length: size }, (_, i) => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    born: 0,
    sway: i * 0.7,
  }))
}

/**
 * Spawn at a point; reuses a free slot, or recycles the oldest
 * lantern when the pool is full (the cap is never exceeded).
 * Returns the spawned lantern, or null for an empty pool.
 */
export function spawnLantern(
  pool: Lantern[],
  x: number,
  y: number,
  z: number,
  now: number,
): Lantern | null {
  if (pool.length === 0) return null
  let slot = pool.find((l) => !l.active)
  if (!slot) {
    slot = pool[0]
    for (const l of pool) if (l.born < slot.born) slot = l
  }
  slot.active = true
  slot.x = x
  slot.y = y
  slot.z = z
  slot.born = now
  return slot
}

/**
 * Advance every active lantern: rise, expire after LANTERN_LIFE_MS.
 * Mutates in place (zero allocation) and returns the active count.
 */
export function stepLanterns(pool: Lantern[], dtMs: number, now: number): number {
  let active = 0
  for (const l of pool) {
    if (!l.active) continue
    if (now - l.born >= LANTERN_LIFE_MS) {
      l.active = false
      continue
    }
    l.y += LANTERN_RISE * (dtMs / 1000)
    active++
  }
  return active
}

export function activeLanternCount(pool: Lantern[]): number {
  let n = 0
  for (const l of pool) if (l.active) n++
  return n
}

/** Turning the festival off clears the sky immediately. */
export function clearLanterns(pool: Lantern[]): void {
  for (const l of pool) l.active = false
}

/** Opacity for a lantern at age `ageMs` — 1 → 0 across the fade. */
export function lanternOpacity(ageMs: number): number {
  if (ageMs <= LANTERN_LIFE_MS - LANTERN_FADE_MS) return 1
  const faded = (ageMs - (LANTERN_LIFE_MS - LANTERN_FADE_MS)) / LANTERN_FADE_MS
  return Math.max(0, Math.min(1, 1 - faded))
}
