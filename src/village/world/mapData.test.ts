import { describe, expect, it } from 'vitest'
import {
  MAP_HEIGHT,
  MAP_ROWS,
  MAP_WIDTH,
  BUILDINGS,
  LEGEND,
  PLACED_OBJECTS,
  parseTerrain,
  parseWorld,
} from './mapData'
import type { TerrainId } from './types'
import { villageLocations } from '../locations'

describe('ASCII map data', () => {
  it('has exactly MAP_HEIGHT rows of MAP_WIDTH characters', () => {
    expect(MAP_ROWS).toHaveLength(MAP_HEIGHT)
    for (const [i, row] of MAP_ROWS.entries()) {
      expect(row.length, `row ${i}`).toBe(MAP_WIDTH)
    }
  })

  it('uses only legend characters', () => {
    const known = new Set(Object.keys(LEGEND))
    for (const [i, row] of MAP_ROWS.entries()) {
      for (const ch of row) {
        expect(known.has(ch), `row ${i} unknown char "${ch}"`).toBe(true)
      }
    }
  })

  it('keeps a transparent backdrop band at the top for the sky', () => {
    expect(LEGEND[' ']).toBe('backdrop')
    expect(parseTerrain()[0]).toBe('backdrop')
    // First walkable row must exist below the band.
    expect(parseTerrain()[4 * MAP_WIDTH]).toBe('grass')
  })
})

describe('parseWorld', () => {
  const world = parseWorld()

  it('computes pixel dimensions from tile dimensions', () => {
    expect(world.widthTiles).toBe(MAP_WIDTH)
    expect(world.heightTiles).toBe(MAP_HEIGHT)
    expect(world.widthPx).toBe(MAP_WIDTH * 16)
    expect(world.heightPx).toBe(MAP_HEIGHT * 16)
  })

  it('contains water and a bridge for the river crossing', () => {
    const terrain = world.terrain
    const has = (id: TerrainId) => terrain.filter((t) => t === id).length
    expect(has('water')).toBeGreaterThan(0)
    expect(has('bridge')).toBeGreaterThan(0)
  })

  it('keeps every building inside the map bounds', () => {
    for (const building of BUILDINGS) {
      expect(building.tx).toBeGreaterThanOrEqual(0)
      expect(building.ty).toBeGreaterThanOrEqual(0)
      expect(building.tx + building.tw).toBeLessThanOrEqual(MAP_WIDTH)
      expect(building.ty + building.th).toBeLessThanOrEqual(MAP_HEIGHT)
    }
  })

  it('keeps every placed object inside the map bounds', () => {
    for (const object of PLACED_OBJECTS) {
      expect(object.tx).toBeGreaterThanOrEqual(0)
      expect(object.ty).toBeGreaterThanOrEqual(0)
      expect(object.tx).toBeLessThan(MAP_WIDTH)
      expect(object.ty).toBeLessThan(MAP_HEIGHT)
    }
  })
})

describe('village locations', () => {
  it('anchors every location inside the world', () => {
    expect(villageLocations).toHaveLength(6)
    for (const location of villageLocations) {
      expect(location.x).toBeGreaterThanOrEqual(0)
      expect(location.y).toBeGreaterThanOrEqual(0)
      expect(location.x).toBeLessThan(MAP_WIDTH * 16)
      expect(location.y).toBeLessThan(MAP_HEIGHT * 16)
    }
  })

  it('anchors each location in front of a real building', () => {
    for (const location of villageLocations) {
      const building = BUILDINGS.find(
        (b) =>
          location.x >= b.tx * 16 &&
          location.x <= (b.tx + b.tw) * 16 &&
          location.y >= b.ty * 16 &&
          location.y <= (b.ty + b.th) * 16,
      )
      expect(building, `${location.id} anchor not over a building`).toBeDefined()
      expect(building?.kind).toBe(location.id)
    }
  })

  it('maps every location to a portfolio route and section', () => {
    for (const location of villageLocations) {
      expect(location.route).toMatch(/^\//)
      expect(location.section.length).toBeGreaterThan(0)
    }
  })
})
