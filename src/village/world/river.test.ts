import { describe, expect, it } from 'vitest'
import {
  BAND_NORTH_MAX,
  BAND_NORTH_MIN,
  BAND_SOUTH_MAX,
  BAND_SOUTH_MIN,
  POND,
  buildPondGeometry,
  buildRiverGeometry,
  buildShoreGeometry,
  pondOutline,
  riverBankSpots,
  riverNorth,
  riverSamples,
  riverSouth,
} from './river'
import { BOAT_LINE } from '../scene/villagerRoutes'
import { SEASON_CONFIG } from '../season/seasonConfig'
import { MAP_HEIGHT, MAP_WIDTH, parseTerrain } from './mapData'
import type { TerrainId } from './types'

/**
 * Phase 3.6 river contracts: the water is one organic surface, but the
 * gameplay anchors (bridge, boat, walker paths, water tiles) must keep
 * working exactly as the tile map defines them.
 */

describe('river banks', () => {
  it('stay inside the water band for the whole reach', () => {
    for (const s of riverSamples(0.25)) {
      expect(s.north).toBeGreaterThanOrEqual(BAND_NORTH_MIN)
      expect(s.north).toBeLessThanOrEqual(BAND_NORTH_MAX)
      expect(s.south).toBeGreaterThanOrEqual(BAND_SOUTH_MIN)
      expect(s.south).toBeLessThanOrEqual(BAND_SOUTH_MAX)
      expect(s.south).toBeGreaterThan(s.north)
    }
  })

  it('are pinned to the bridge deck footprint', () => {
    for (let x = -3; x <= 2; x += 0.25) {
      expect(riverNorth(x)).toBeCloseTo(12, 6)
      expect(riverSouth(x)).toBeCloseTo(16, 6)
    }
  })

  it('always leave the mid-line (z 13.5) open water', () => {
    for (let x = -40; x <= 40; x += 0.25) {
      expect(riverNorth(x)).toBeLessThan(13.5)
      expect(riverSouth(x)).toBeGreaterThan(13.5)
    }
  })

  it('carry the boat line with clearance for its hull', () => {
    for (let x = BOAT_LINE.fromX; x <= BOAT_LINE.toX; x += 0.25) {
      expect(riverNorth(x)).toBeLessThan(BOAT_LINE.z - 0.55)
      expect(riverSouth(x)).toBeGreaterThan(BOAT_LINE.z + 0.55)
    }
  })

  it('vary the width organically (no straight-sided canal)', () => {
    let min = Infinity
    let max = -Infinity
    for (let x = -40; x <= 40; x += 0.25) {
      const w = riverSouth(x) - riverNorth(x)
      min = Math.min(min, w)
      max = Math.max(max, w)
    }
    expect(min).toBeGreaterThan(0.9)
    expect(max - min).toBeGreaterThan(0.8)
    expect(max).toBeLessThanOrEqual(4)
  })

  it('curve smoothly — no 90° corners anywhere', () => {
    const samples = riverSamples(0.25)
    const slope = (i: number) => {
      const a = samples[i]
      const b = samples[i + 1]
      return Math.atan2(b.south - a.south, b.x - a.x)
    }
    for (let i = 0; i < samples.length - 2; i++) {
      const turn = Math.abs(slope(i + 1) - slope(i))
      expect(turn, `bank turn at x=${samples[i].x.toFixed(2)}`).toBeLessThan(0.4)
    }
  })
})

describe('pond', () => {
  it('stays within its tiles and never floods dry land', () => {
    const outline = pondOutline()
    for (const o of outline) {
      expect(o.x).toBeGreaterThan(-32.3)
      expect(o.x).toBeLessThan(-24.7)
      expect(o.z).toBeGreaterThan(6)
    }
  })

  it('connects to the river instead of ending behind a grass strip', () => {
    const outline = pondOutline()
    expect(outline.some((o) => o.onRiver)).toBe(true)
    // Every clamped point sits exactly on the river's north bank.
    for (const o of outline) {
      if (!o.onRiver) continue
      expect(o.z).toBeCloseTo(riverNorth(o.x), 6)
    }
  })

  it('meets the river with rounded corners, not a hard kink', () => {
    const outline = pondOutline()
    const turnAt = (i: number) => {
      const a = outline[i]
      const b = outline[(i + 1) % outline.length]
      const c = outline[(i + 2) % outline.length]
      const first = Math.atan2(b.z - a.z, b.x - a.x)
      const second = Math.atan2(c.z - b.z, c.x - b.x)
      const delta = Math.abs(second - first)
      return delta > Math.PI ? Math.PI * 2 - delta : delta
    }
    let max = 0
    for (let i = 0; i < outline.length; i++) max = Math.max(max, turnAt(i))
    // The clamped confluence used to hinge at 45°; the Chaikin cut keeps
    // every vertex below ~25°, i.e. a visibly smooth mouth.
    expect(max).toBeLessThan((26 * Math.PI) / 180)
  })

  it('has a centre inside the pond tiles', () => {
    expect(POND.cx).toBeGreaterThan(-32)
    expect(POND.cx).toBeLessThan(-25)
    expect(POND.cz).toBeGreaterThan(6)
    expect(POND.cz).toBeLessThan(12)
  })
})

describe('map compatibility', () => {
  it('covers exactly the map water tiles (river rows + pond block)', () => {
    const terrain = parseTerrain()
    for (let ty = 0; ty < MAP_HEIGHT; ty++) {
      for (let tx = 0; tx < MAP_WIDTH; tx++) {
        const id = terrain[ty * MAP_WIDTH + tx] as TerrainId
        if (id !== 'water') continue
        const riverRow = ty >= 36 && ty <= 39
        const pondBlock = tx >= 4 && tx <= 11 && ty >= 30 && ty <= 35
        expect(riverRow || pondBlock, `water tile ${tx},${ty} outside river/pond`).toBe(true)
      }
    }
  })

  it('keeps water colours defined for all four seasons', () => {
    for (const id of ['spring', 'summer', 'autumn', 'winter'] as const) {
      expect(SEASON_CONFIG[id].water).toMatch(/^#[0-9a-f]{6}$/i)
      expect(SEASON_CONFIG[id].snow).toBe(id === 'winter')
    }
  })

  it('keeps reeds and pebbles on land, just outside the water', () => {
    const spots = riverBankSpots()
    expect(spots.length).toBeGreaterThan(20)
    for (const s of spots) {
      const inside = s.z > riverNorth(s.x) + 0.02 && s.z < riverSouth(s.x) - 0.02
      expect(inside, `bank spot ${s.x.toFixed(2)},${s.z.toFixed(2)} in the water`).toBe(false)
    }
  })
})

describe('geometry', () => {
  const valid = (positions: Float32Array, indices: Uint32Array) => {
    for (const v of positions) expect(Number.isFinite(v)).toBe(true)
    const verts = positions.length / 3
    expect(indices.length).toBeGreaterThan(0)
    expect(indices.length % 3).toBe(0)
    for (const i of indices) {
      expect(i).toBeGreaterThanOrEqual(0)
      expect(i).toBeLessThan(verts)
    }
  }

  it('builds the river surface', () => valid(buildRiverGeometry().positions, buildRiverGeometry().indices))
  it('builds the pond fan', () => valid(buildPondGeometry().positions, buildPondGeometry().indices))
  it('builds the shoreline strip', () =>
    valid(buildShoreGeometry().positions, buildShoreGeometry().indices))
})
