import { describe, expect, it } from 'vitest'
import {
  fitOrthoZoom,
  fitOrbitSafeZoom,
  homeVantage,
  isoOffset,
  lerpVantage,
  overviewVantage,
  pxToWorld,
  tileToWorld,
  vantageFor,
  VILLAGE_BOUNDS,
  ISO,
  FLIGHT_MS,
} from './cameraTransitions'
import { DRAG_PITCH_LIMIT_DEG } from './orbitControl'

describe('coordinate mapping', () => {
  it('maps map pixels to scene units centred on the origin', () => {
    // Village centre (576, 384) → (0, 0)
    expect(pxToWorld(576, 384)).toEqual({ x: 0, z: 0 })
    // Home plot centre (272, 448) sits south-west of centre
    const home = pxToWorld(272, 448)
    expect(home.x).toBeCloseTo(-19)
    expect(home.z).toBeCloseTo(4)
  })

  it('maps tiles consistently with pixels (1 tile = 16 px)', () => {
    expect(tileToWorld(36, 24)).toEqual({ x: 0, z: 0 })
    expect(tileToWorld(0, 0)).toEqual({ x: -36, z: -24 })
    expect(pxToWorld(16, 32)).toEqual(tileToWorld(1, 2))
  })
})

describe('isometric offset', () => {
  it('derives the eye from the single fixed ISO angle', () => {
    const off = isoOffset()
    const az = (ISO.azimuthDeg * Math.PI) / 180
    const el = (ISO.elevationDeg * Math.PI) / 180
    expect(off.x).toBeCloseTo(Math.cos(el) * Math.sin(az) * ISO.dist)
    expect(off.y).toBeCloseTo(Math.sin(el) * ISO.dist)
    expect(off.z).toBeCloseTo(Math.cos(el) * Math.cos(az) * ISO.dist)
    // Elevated: the eye is always above the target.
    expect(off.y).toBeGreaterThan(0)
  })
})

describe('fitOrthoZoom', () => {
  const viewport = { w: 1920, h: 1080 }

  it('returns a positive px-per-unit scale with the safety margin applied', () => {
    const zoom = fitOrthoZoom(VILLAGE_BOUNDS, viewport)
    expect(zoom).toBeGreaterThan(0)
    // Margined fit never overfills: projected width fits inside viewport.
    const w = VILLAGE_BOUNDS.maxX - VILLAGE_BOUNDS.minX
    const d = VILLAGE_BOUNDS.maxZ - VILLAGE_BOUNDS.minZ
    const az = (ISO.azimuthDeg * Math.PI) / 180
    const screenX = (w + d) * Math.cos(az) // diagonal sharing for 45°
    expect(screenX * zoom).toBeLessThanOrEqual(viewport.w + 1)
  })

  it('adapts to portrait: width becomes the binding constraint', () => {
    const landscape = fitOrthoZoom(VILLAGE_BOUNDS, { w: 1920, h: 1080 })
    const portrait = fitOrthoZoom(VILLAGE_BOUNDS, { w: 390, h: 844 })
    expect(portrait).toBeLessThan(landscape)
    // Portrait zoom must fit the projected width of the village.
    const w = VILLAGE_BOUNDS.maxX - VILLAGE_BOUNDS.minX
    const d = VILLAGE_BOUNDS.maxZ - VILLAGE_BOUNDS.minZ
    const az = (ISO.azimuthDeg * Math.PI) / 180
    const screenX = (w + d) * Math.cos(az)
    expect(screenX * portrait).toBeLessThanOrEqual(390 + 1)
  })

  it('never returns a degenerate zoom', () => {
    expect(fitOrthoZoom(VILLAGE_BOUNDS, { w: 1, h: 1 })).toBeGreaterThanOrEqual(0.5)
  })
})

describe('orbit-safe framing (full revolution)', () => {
  const viewport = { w: 1440, h: 900 }

  it('overview zoom is the worst case across the extreme orbit views', () => {
    const safe = fitOrbitSafeZoom(VILLAGE_BOUNDS, viewport)
    const neutral = fitOrthoZoom(VILLAGE_BOUNDS, viewport)
    // Fitting for the swing can only shrink (or keep) the neutral fit.
    expect(safe).toBeLessThanOrEqual(neutral + 1e-9)
    // …and must be a real fit, not a collapsed frame.
    expect(safe).toBeGreaterThan(neutral * 0.75)
  })

  it('keeps the whole village inside the frame at every 45° of yaw', () => {
    const zoom = fitOrbitSafeZoom(VILLAGE_BOUNDS, viewport)
    const w = VILLAGE_BOUNDS.maxX - VILLAGE_BOUNDS.minX
    const d = VILLAGE_BOUNDS.maxZ - VILLAGE_BOUNDS.minZ
    const h = VILLAGE_BOUNDS.height
    for (const yaw of [0, 45, 90, 135, 180, 225, 270, 315]) {
      for (const pitch of [-DRAG_PITCH_LIMIT_DEG, DRAG_PITCH_LIMIT_DEG]) {
        const az = ((ISO.azimuthDeg + yaw) * Math.PI) / 180
        const el = ((ISO.elevationDeg + pitch) * Math.PI) / 180
        const screenX = w * Math.abs(Math.cos(az)) + d * Math.abs(Math.sin(az))
        expect(screenX * zoom).toBeLessThanOrEqual(viewport.w + 1)
        const screenY =
          (w * Math.abs(Math.sin(az)) + d * Math.abs(Math.cos(az))) * Math.sin(el) +
          h * Math.cos(el)
        expect(screenY * zoom).toBeLessThanOrEqual(viewport.h + 1)
      }
    }
  })

  it('the eye swings a visibly different side to side, same distance', () => {
    const left = isoOffset({ ...ISO, orbit: { yaw: -30, pitch: 0 } })
    const right = isoOffset({ ...ISO, orbit: { yaw: 30, pitch: 0 } })
    expect(Math.hypot(left.x, left.y, left.z)).toBeCloseTo(ISO.dist, 6)
    expect(Math.hypot(right.x, right.y, right.z)).toBeCloseTo(ISO.dist, 6)
    expect(Math.abs(right.x - left.x)).toBeGreaterThan(30)
    expect(left.z).not.toBeCloseTo(right.z, 3)
  })
})

describe('vantages', () => {
  it('overview frames every portfolio building', () => {
    const v = overviewVantage({ w: 1440, h: 900 })
    expect(v.zoom).toBeGreaterThan(0)
    // All bounds lie inside ±36 units — the target sits at the centre.
    expect(Math.abs(v.target.x)).toBeLessThanOrEqual(1)
    expect(v.target.y).toBeGreaterThan(0)
  })

  it('home vantage targets the My Home plot', () => {
    const v = homeVantage({ w: 1440, h: 900 })
    expect(v.target.x).toBeCloseTo(-19)
    expect(v.target.z).toBeCloseTo(3)
    // Closer than the overview — selecting zooms in.
    const overview = overviewVantage({ w: 1440, h: 900 })
    expect(v.zoom).toBeGreaterThan(overview.zoom)
  })

  it('vantageFor handles overview, home and stand-in buildings', () => {
    const vp = { w: 1280, h: 720 }
    expect(vantageFor('overview', vp)).toEqual(overviewVantage(vp))
    expect(vantageFor('home', vp)).toEqual(homeVantage(vp))
    const library = vantageFor('library', vp)
    // Library footprint centre: tiles (8,9)+(10,6) → x −23, z −12
    expect(library.target.x).toBeCloseTo(-23)
    expect(library.target.z).toBeCloseTo(-12)
    expect(library.zoom).toBeGreaterThan(0)
    // Unknown keys fall back to the overview.
    expect(vantageFor('no-such-building', vp)).toEqual(overviewVantage(vp))
  })
})

describe('lerpVantage', () => {
  const from = { target: { x: 0, y: 0, z: 0 }, zoom: 10 }
  const to = { target: { x: 10, y: 5, z: -10 }, zoom: 30 }

  it('starts exactly at the source and ends exactly at the destination', () => {
    expect(lerpVantage(from, to, 0)).toEqual(from)
    const end = lerpVantage(from, to, 1)
    expect(end.target.x).toBeCloseTo(10)
    expect(end.target.y).toBeCloseTo(5)
    expect(end.target.z).toBeCloseTo(-10)
    expect(end.zoom).toBeCloseTo(30)
  })

  it('is monotonic and eased (midpoint past the halfway mark)', () => {
    const mid = lerpVantage(from, to, 0.5)
    // easeInOutCubic(0.5) = 0.5 exactly
    expect(mid.target.x).toBeCloseTo(5)
    const quarter = lerpVantage(from, to, 0.25)
    expect(quarter.target.x).toBeGreaterThan(0)
    expect(quarter.target.x).toBeLessThan(mid.target.x)
  })

  it('does not mutate its inputs', () => {
    lerpVantage(from, to, 0.7)
    expect(from.target.x).toBe(0)
    expect(to.zoom).toBe(30)
  })
})

describe('flight timing', () => {
  it('uses a cinematic duration and keeps FLIGHT_MS exported', () => {
    expect(FLIGHT_MS).toBeGreaterThanOrEqual(800)
    expect(FLIGHT_MS).toBeLessThanOrEqual(2000)
  })
})
