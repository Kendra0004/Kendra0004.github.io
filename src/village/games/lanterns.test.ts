import { describe, expect, it } from 'vitest'
import {
  LANTERN_LIFE_MS,
  LANTERN_POOL_SIZE,
  LANTERN_RISE,
  activeLanternCount,
  clearLanterns,
  createLanternPool,
  lanternOpacity,
  spawnLantern,
  stepLanterns,
} from './lanterns'

/**
 * Lantern pool contract: fixed cap, oldest-recycled spawn, rise and
 * fade on the clock, zero-allocation stepping (the frame loop calls
 * this every frame).
 */

describe('lantern pool', () => {
  it('starts empty at the fixed cap', () => {
    const pool = createLanternPool()
    expect(pool).toHaveLength(LANTERN_POOL_SIZE)
    expect(activeLanternCount(pool)).toBe(0)
  })

  it('spawns at the tap point and rises over time', () => {
    const pool = createLanternPool()
    const l = spawnLantern(pool, 10, 20, -30, 1000)
    expect(l).not.toBeNull()
    expect(activeLanternCount(pool)).toBe(1)
    expect([l!.x, l!.y, l!.z]).toEqual([10, 20, -30])
    const count = stepLanterns(pool, 500, 1500)
    expect(count).toBe(1)
    expect(l!.y).toBeCloseTo(20 + LANTERN_RISE * 0.5)
  })

  it('never exceeds the cap: the oldest lantern is recycled', () => {
    const pool = createLanternPool()
    for (let i = 0; i < LANTERN_POOL_SIZE; i++) spawnLantern(pool, i, 0, 0, 1000 + i)
    expect(activeLanternCount(pool)).toBe(LANTERN_POOL_SIZE)
    const extra = spawnLantern(pool, 99, 0, 0, 5000)
    expect(activeLanternCount(pool)).toBe(LANTERN_POOL_SIZE)
    expect(extra!.x).toBe(99)
    expect(extra!.born).toBe(5000)
    // The recycled slot was the oldest spawn (born 1000).
    expect(pool.some((l) => l.born === 1000)).toBe(false)
  })

  it('expires after its lifetime', () => {
    const pool = createLanternPool()
    const l = spawnLantern(pool, 0, 0, 0, 0)
    stepLanterns(pool, 16, LANTERN_LIFE_MS - 1)
    expect(activeLanternCount(pool)).toBe(1)
    stepLanterns(pool, 16, LANTERN_LIFE_MS)
    expect(activeLanternCount(pool)).toBe(0)
    expect(l!.active).toBe(false)
  })

  it('clearing turns the sky off immediately', () => {
    const pool = createLanternPool()
    spawnLantern(pool, 1, 2, 3, 0)
    spawnLantern(pool, 4, 5, 6, 0)
    clearLanterns(pool)
    expect(activeLanternCount(pool)).toBe(0)
    expect(stepLanterns(pool, 16, 100)).toBe(0)
  })

  it('fades out over the last stretch of life', () => {
    expect(lanternOpacity(0)).toBe(1)
    expect(lanternOpacity(LANTERN_LIFE_MS - 3000)).toBe(1)
    expect(lanternOpacity(LANTERN_LIFE_MS)).toBe(0)
    const mid = lanternOpacity(LANTERN_LIFE_MS - 1250)
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(1)
  })

  it('an empty pool refuses to spawn', () => {
    expect(spawnLantern([], 0, 0, 0, 0)).toBeNull()
  })
})
