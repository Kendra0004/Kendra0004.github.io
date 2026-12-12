import { describe, expect, it } from 'vitest'
import { BRIDGE, BRIDGE_TILES } from './bridge'
import { WATER_SURFACE_Y, WATER_WAVE_AMPLITUDE, riverNorth, riverSouth } from './river'

/**
 * Phase 3.6 bridge contracts: the railings must follow the crossing,
 * not the river flow. The river runs east–west (flow +X), the village
 * path crosses north–south (crossing +Z) — so the rails are lines of
 * constant x spanning the full deck depth.
 */
describe('bridge geometry', () => {
  it('runs its rails along the crossing (constant x), not along the flow', () => {
    expect(BRIDGE.railX).toHaveLength(2)
    // Two distinct x lines …
    expect(new Set(BRIDGE.railX).size).toBe(2)
    // … at the deck's east/west edges, so both path entrances stay open.
    expect(Math.min(...BRIDGE.railX)).toBe(BRIDGE.x0)
    expect(Math.max(...BRIDGE.railX)).toBe(BRIDGE.x1)
  })

  it('spans the full river width at the deck', () => {
    for (const x of BRIDGE.railX) {
      expect(BRIDGE.z0).toBeCloseTo(riverNorth(x), 6)
      expect(BRIDGE.z1).toBeCloseTo(riverSouth(x), 6)
    }
  })

  it('has a deck that matches the map bridge tiles', () => {
    expect(BRIDGE.x0).toBe(BRIDGE_TILES.tx0 - 36)
    expect(BRIDGE.x1).toBe(BRIDGE_TILES.tx1 + 1 - 36)
    expect(BRIDGE.z0).toBe(BRIDGE_TILES.ty0 - 24)
    expect(BRIDGE.z1).toBe(BRIDGE_TILES.ty1 + 1 - 24)
  })

  it('keeps the deck above the animated water surface', () => {
    expect(BRIDGE.deckY).toBeGreaterThan(WATER_SURFACE_Y + WATER_WAVE_AMPLITUDE)
  })
})
