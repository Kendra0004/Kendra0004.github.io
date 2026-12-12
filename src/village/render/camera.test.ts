import { describe, expect, it } from 'vitest'
import {
  SIDE_CROP,
  buildingCamera,
  clampCamera,
  easeCamera,
  easeInOutCubic,
  overviewCamera,
  overviewZoom,
  type View,
} from './camera'
import type { Building, World } from '../world/types'

const world: World = {
  widthTiles: 72,
  heightTiles: 48,
  widthPx: 1152,
  heightPx: 768,
  terrain: [],
  objects: [],
  buildings: [
    { kind: 'tech-center', tx: 50, ty: 9, tw: 12, th: 7 },
    { kind: 'library', tx: 8, ty: 9, tw: 10, th: 6 },
  ],
}

/** Desktop16:9 logical frame (the classic fixed size). */
const desktop: View = { w: 480, h: 270 }
/** Phone portrait logical frame. */
const phone: View = { w: 270, h: 584 }

describe('clampCamera', () => {
  it('clamps to world bounds at reading zoom', () => {
    expect(clampCamera(-50, -50, 1, world, desktop)).toEqual({ x: 0, y: 0, zoom: 1 })
    expect(clampCamera(9999, 9999, 1, world, desktop)).toEqual({
      x: 1152 - 480,
      y: 768 - 270,
      zoom: 1,
    })
  })

  it('allows centring offsets when zoomed out beyond the world size', () => {
    const zoom = overviewZoom(world, desktop)
    const cam = clampCamera(-9999, -9999, zoom, world, desktop)
    expect(cam.x).toBeLessThanOrEqual(0)
    expect(cam.y).toBeLessThanOrEqual(0)
  })
})

describe('overviewCamera', () => {
  it('fits the entire world inside a 16:9 viewport', () => {
    const cam = overviewCamera(world, desktop)
    expect(cam.zoom).toBeLessThan(1)
    // Every world edge is visible: nothing cropped, world centred.
    expect((0 - cam.x) * cam.zoom).toBeGreaterThanOrEqual(-0.5)
    expect((world.widthPx - cam.x) * cam.zoom).toBeLessThanOrEqual(480 + 0.5)
    expect((0 - cam.y) * cam.zoom).toBeGreaterThanOrEqual(-0.5)
    expect((world.heightPx - cam.y) * cam.zoom).toBeLessThanOrEqual(270 + 0.5)
  })

  it('fills the width of a portrait viewport (crops only side forest)', () => {
    const cam = overviewCamera(world, phone)
    const visibleW = phone.w / cam.zoom
    // Full-bleed horizontally: no empty margins beside the map…
    expect(visibleW).toBeLessThanOrEqual(world.widthPx)
    // …but zoomed in enough to crop at most SIDE_CROP of border forest.
    expect(visibleW).toBeGreaterThanOrEqual(world.widthPx - SIDE_CROP - 0.5)
    // Buildings (x ≥ 118 with eaves) stay inside the visible area.
    expect((0 - cam.x) * cam.zoom).toBeLessThanOrEqual(0) // left edge at/before map edge
    expect(cam.x).toBeGreaterThanOrEqual(0) // interior, not off-map
  })

  it('leaves sky above the horizon in any aspect', () => {
    for (const view of [desktop, phone]) {
      const cam = overviewCamera(world, view)
      expect(cam.y).toBeLessThan(0) // sky band visible above the map top
    }
  })
})

describe('buildingCamera', () => {
  it('centres the building at reading zoom', () => {
    const building: Building = world.buildings[0]
    const cam = buildingCamera(building, world, desktop)
    expect(cam.zoom).toBe(1)
    expect(cam.x).toBe((building.tx + building.tw / 2) * 16 - 240)
    expect(cam.y).toBe((building.ty + building.th / 2) * 16 - 135)
  })

  it('clamps when the building sits near a world edge', () => {
    const building: Building = { kind: 'library', tx: 8, ty: 9, tw: 10, th: 6 }
    const cam = buildingCamera(building, world, desktop)
    expect(cam.x).toBe(0) // 208 - 240 is off-world; clamped
  })

  it('adapts centring to a portrait view', () => {
    const building: Building = world.buildings[1] // library
    const cam = buildingCamera(building, world, phone)
    expect(cam.zoom).toBe(1)
    expect(cam.x).toBe((building.tx + building.tw / 2) * 16 - phone.w / 2)
  })
})

describe('easeInOutCubic', () => {
  it('hits the endpoints exactly', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(1)).toBe(1)
  })

  it('is 0.5 at the midpoint and monotonic', () => {
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5)
    let prev = -1
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const v = easeInOutCubic(t)
      expect(v).toBeGreaterThanOrEqual(prev)
      prev = v
    }
  })

  it('clamps out-of-range input', () => {
    expect(easeInOutCubic(-3)).toBe(0)
    expect(easeInOutCubic(7)).toBe(1)
  })
})

describe('easeCamera', () => {
  const from = { x: 0, y: 0, zoom: 0.35 }
  const to = { x: 300, y: 200, zoom: 1 }

  it('starts at the origin vantage and lands on the target', () => {
    expect(easeCamera(from, to, 0)).toEqual(from)
    expect(easeCamera(from, to, 1)).toEqual(to)
  })

  it('interpolates through the midpoint eased', () => {
    const mid = easeCamera(from, to, 0.5)
    expect(mid.x).toBe(150)
    expect(mid.y).toBe(100)
    expect(mid.zoom).toBeCloseTo(0.675, 5)
  })

  it('snaps position to whole pixels', () => {
    const awkward = easeCamera({ x: 0, y: 0, zoom: 1 }, { x: 7, y: 3, zoom: 1 }, 0.31)
    expect(Number.isInteger(awkward.x)).toBe(true)
    expect(Number.isInteger(awkward.y)).toBe(true)
  })
})
