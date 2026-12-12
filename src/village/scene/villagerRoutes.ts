/**
 * Where the village LIFE moves (Phase 4): walking routes, the river
 * boat line and the animal spots.
 *
 * Pure data + math — no React, no three.js — so the placement rules
 * are unit-testable against the real tile map:
 *  - every walker route stays on `path`/`bridge` tiles,
 *  - routes are pairwise DISJOINT (two villagers can never meet on
 *    the same tile), and none crosses the Village Hall stair zone,
 *  - the boat line lies in open water, clear of the bridge and banks,
 *  - animal spots sit on grass, outside every building footprint.
 *
 * Tile → world: world = (tx − 36, ty − 24) (see cameraTransitions
 * tileToWorld). Route points are tile CENTRES (+0.5) so a 1-unit-wide
 * path centres a villager exactly.
 */

import { MAP_ROWS, MAP_HEIGHT, MAP_WIDTH } from '../world/mapData'
import type { Season } from '../season/seasonTypes'

/** Tile centre → world coordinates. */
export function tileCenter(tx: number, ty: number): [number, number] {
  return [tx - 36 + 0.5, ty - 24 + 0.5]
}

/** Terrain under a tile (' ' outside the map). */
export function tileTerrain(tx: number, ty: number): string {
  if (ty < 0 || ty >= MAP_HEIGHT || tx < 0 || tx >= MAP_WIDTH) return ' '
  return MAP_ROWS[ty][tx] ?? ' '
}

export interface WalkerRoute {
  id: string
  /** Tile-space polyline (axis-aligned segments only). */
  tiles: readonly (readonly [number, number])[]
  /** Closed loop (no end pauses) vs ping-pong with a pause at each end. */
  loop: boolean
  /** World units per second (0.7–1.1: a slow village stroll). */
  speed: number
  /** Pause at each end for ping-pong routes (ms). */
  pauseMs: number
}

/**
 * The five walking routes. Tile sets are pairwise disjoint:
 *
 *  - square      : perimeter of the central plaza (rows 17/20 × cols
 *                  28–43 + side columns), continuous loop,
 *  - hall-west   : row 9 west of the hall stair (cols 30–33),
 *  - north-spine : the vertical lane north of the plaza (col 34,
 *                  rows 10–16) — ends where the plaza route begins,
 *  - south-spine : col 34 rows 21–27 (south of the plaza),
 *  - river-bridge: col 34 rows 29–45, across the bridge over the
 *                  river — the long stroll.
 *
 * The hall stair occupies world x −1.55…1.55 on row 9, which is why
 * row 9 is walked only west of tile 34 (cols 30–33 end at world
 * x −2.5 centre, body radius ≈ 0.3 → clear of the stair by ≥1.1).
 */
export const WALKER_ROUTES: readonly WalkerRoute[] = [
  { id: 'square', tiles: [[28, 17], [43, 17], [43, 20], [28, 20], [28, 17]], loop: true, speed: 0.85, pauseMs: 0 },
  { id: 'hall-west', tiles: [[30, 9], [33, 9]], loop: false, speed: 0.7, pauseMs: 2400 },
  { id: 'north-spine', tiles: [[34, 10], [34, 16]], loop: false, speed: 0.95, pauseMs: 1600 },
  { id: 'south-spine', tiles: [[34, 21], [34, 27]], loop: false, speed: 0.75, pauseMs: 2800 },
  { id: 'river-bridge', tiles: [[34, 30], [34, 45]], loop: false, speed: 1.05, pauseMs: 1800 },
] as const

/** Routes kept on small screens (three, the most visible ones). */
export const WALKER_ROUTE_IDS_SMALL = ['square', 'north-spine', 'river-bridge'] as const

/** True on phone-sized viewports (walker count drops there). */
export function isSmallScreen(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
}

/** Pick the active routes: five on desktop, three on small screens. */
export function selectWalkerRoutes(small: boolean): WalkerRoute[] {
  if (!small) return [...WALKER_ROUTES]
  return WALKER_ROUTES.filter((r) =>
    (WALKER_ROUTE_IDS_SMALL as readonly string[]).includes(r.id),
  )
}

/** Convert a route's tile polyline to world-space tile centres. */
export function routePoints(
  tiles: readonly (readonly [number, number])[],
): [number, number][] {
  return routeGeom(tiles).points
}

/** Cached geometry (points + length) per tile polyline — no per-frame
 *  allocation: stepWalker and the frame loop share one copy. */
export interface RouteGeom {
  points: [number, number][]
  length: number
}

const geomCache = new WeakMap<readonly (readonly [number, number])[], RouteGeom>()

export function routeGeom(tiles: readonly (readonly [number, number])[]): RouteGeom {
  const hit = geomCache.get(tiles)
  if (hit) return hit
  const points: [number, number][] = tiles.map(([tx, ty]) => tileCenter(tx, ty))
  let length = 0
  for (let i = 0; i + 1 < points.length; i++) {
    length += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1])
  }
  const geom: RouteGeom = { points, length }
  geomCache.set(tiles, geom)
  return geom
}

/** Every tile a route passes over (inclusive, stepping one tile). */
export function routeTiles(
  tiles: readonly (readonly [number, number])[],
): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i + 1 < tiles.length; i++) {
    const [x0, y0] = tiles[i]
    const [x1, y1] = tiles[i + 1]
    const dx = Math.sign(x1 - x0)
    const dy = Math.sign(y1 - y0)
    let x = x0
    let y = y0
    out.push([x, y])
    while (x !== x1 || y !== y1) {
      x += dx
      y += dy
      out.push([x, y])
    }
  }
  return out
}

/** Polyline length in world units (loop routes exclude the closing edge). */
export function routeLength(points: readonly [number, number][]): number {
  const cached = lengthCache.get(points)
  if (cached !== undefined) return cached
  let len = 0
  for (let i = 0; i + 1 < points.length; i++) {
    len += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1])
  }
  lengthCache.set(points, len)
  return len
}

const lengthCache = new WeakMap<readonly [number, number][], number>()

export interface RouteSample {
  x: number
  z: number
  /** Heading in radians (direction of travel along the segment). */
  heading: number
  /** True when a ping-pong route sits exactly at an end (for pauses). */
  atStart: boolean
  atEnd: boolean
}

/**
 * Position along a route at distance `dist`.
 *  - loop routes wrap modulo the total length,
 *  - ping-pong routes reflect (triangle wave), so the caller can
 *    advance `dist` monotonically forever.
 */
export function sampleRoute(
  points: readonly [number, number][],
  loop: boolean,
  dist: number,
): RouteSample {
  const len = routeLength(points)
  let d = dist
  let atStart = false
  let atEnd = false
  if (len <= 0) {
    const [x, z] = points[0]
    return { x, z, heading: 0, atStart: true, atEnd: true }
  }
  if (loop) {
    d = d % len
    if (d < 0) d += len
  } else {
    const cycle = 2 * len
    let m = d % cycle
    if (m < 0) m += cycle
    if (m <= len) {
      d = m
      atStart = d < 1e-9
      atEnd = d > len - 1e-9
    } else {
      d = cycle - m
      atStart = d < 1e-9
      atEnd = d > len - 1e-9
    }
  }
  let acc = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, z0] = points[i]
    const [x1, z1] = points[i + 1]
    const seg = Math.hypot(x1 - x0, z1 - z0)
    if (d <= acc + seg || i === points.length - 2) {
      const t = seg > 0 ? Math.min(1, Math.max(0, (d - acc) / seg)) : 0
      return {
        x: x0 + (x1 - x0) * t,
        z: z0 + (z1 - z0) * t,
        heading: Math.atan2(x1 - x0, z1 - z0),
        atStart,
        atEnd,
      }
    }
    acc += seg
  }
  const [x, z] = points[points.length - 1]
  return { x, z, heading: 0, atStart, atEnd }
}

/** Mutable per-walker runtime state (kept in a ref, no per-frame alloc). */
export interface WalkerState {
  /** Distance travelled along the route (world units). */
  dist: number
  /** Ping-pong direction (loops always walk forward). */
  dir: 1 | -1
  /** Timestamp until which the walker rests at an end (ms). */
  waitUntil: number
}

export function createWalkerState(offset = 0): WalkerState {
  return { dist: offset, dir: 1, waitUntil: 0 }
}

/**
 * Advance one walker by dt seconds. Ping-pong walkers rest `pauseMs`
 * at each end before turning; loop walkers never stop. Mutates `st`
 * in place (called from useFrame — zero allocations).
 */
export function stepWalker(route: WalkerRoute, st: WalkerState, dt: number, now: number): void {
  if (now < st.waitUntil) return
  const len = routeGeom(route.tiles).length
  st.dist += st.dir * route.speed * dt
  if (route.loop) {
    st.dist %= len
    if (st.dist < 0) st.dist += len
    return
  }
  if (st.dist >= len) {
    st.dist = len
    st.dir = -1
    st.waitUntil = now + route.pauseMs
  } else if (st.dist <= 0) {
    st.dist = 0
    st.dir = 1
    st.waitUntil = now + route.pauseMs
  }
}

/* ------------------------------------------------------------------ */
/* River boat                                                          */
/* ------------------------------------------------------------------ */

/**
 * The boat's line on the river (world coords). River rows 36–39 = z
 * 12…16; the deck sits at z 13.5 (mid-channel, banks ≥2 units away).
 * The bridge spans x −3…1 — the line runs EAST of it (x 5.5…25.5),
 * so the boat never passes under or clips the bridge, and it stays
 * visible from the default overview.
 */
export const BOAT_LINE = { fromX: 5.5, toX: 25.5, z: 13.5 } as const

/** Boat speed: world units per second (a slow drift, ~40 s per leg). */
export const BOAT_SPEED = 0.5

/** Ping-pong progress t ∈ [0,1] from a monotonic distance. */
export function boatT(distance: number): number {
  const span = BOAT_LINE.toX - BOAT_LINE.fromX
  const cycle = 2 * span
  let m = distance % cycle
  if (m < 0) m += cycle
  return m <= span ? m / span : (cycle - m) / span
}

/** Smooth end-of-leg easing (slows into the turn, like drifting). */
export function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t)
}

export function boatPosition(distance: number): { x: number; z: number } {
  const t = easeInOutSine(boatT(distance))
  return {
    x: BOAT_LINE.fromX + (BOAT_LINE.toX - BOAT_LINE.fromX) * t,
    z: BOAT_LINE.z,
  }
}

/* ------------------------------------------------------------------ */
/* Animals                                                             */
/* ------------------------------------------------------------------ */

/** Rabbit spots (world, grass). Two, far apart. */
export const RABBIT_SPOTS: readonly [number, number][] = [
  [8, -13],
  [-26, 4],
]

/** The cat's favourite spot: the cottage edge under the cherry tree. */
export const CAT_SPOT: readonly [number, number] = [-12, -8]

/** One bird: a circle orbit (cx, cz centre; radius; y) or a perch. */
export interface BirdCircle {
  cx: number
  cz: number
  radius: number
  y: number
  speed: number
  phase: number
}

/** Birds circle high above the village (centre, radius, height). */
export const BIRD_CIRCLES: readonly BirdCircle[] = [
  { cx: 2, cz: -2, radius: 11, y: 10.5, speed: 0.11, phase: 0 },
  { cx: -6, cz: 6, radius: 9, y: 9.5, speed: -0.09, phase: 2.1 },
]

/**
 * Seasonal bird population (Phase wildlife enhancement).
 * Winter keeps exactly the two circle birds above. Spring adds two
 * gentle between-tree arcs, Summer adds four more (highest activity),
 * Autumn adds two distant arcs. `BIRD_PERCHES` are static perch
 * groups, used for Spring and Summer only.
 */
export const SEASONAL_BIRDS: Record<Season, readonly BirdCircle[]> = {
  winter: BIRD_CIRCLES,
  spring: [
    ...BIRD_CIRCLES,
    { cx: -6, cz: -10, radius: 5, y: 5.5, speed: 0.05, phase: 1.2 },
    { cx: 10, cz: -8, radius: 4, y: 5, speed: -0.04, phase: 3.3 },
  ],
  summer: [
    ...BIRD_CIRCLES,
    { cx: -6, cz: -10, radius: 5, y: 5.5, speed: 0.05, phase: 1.2 },
    { cx: 10, cz: -8, radius: 4, y: 5, speed: -0.04, phase: 3.3 },
    { cx: 0, cz: -14, radius: 6, y: 6, speed: 0.06, phase: 4.4 },
    { cx: 18, cz: 8, radius: 5, y: 6, speed: -0.05, phase: 5.6 },
  ],
  autumn: [
    ...BIRD_CIRCLES,
    { cx: -6, cz: -10, radius: 5, y: 5.5, speed: 0.05, phase: 1.2 },
    { cx: 10, cz: -8, radius: 4, y: 5, speed: -0.04, phase: 3.3 },
  ],
}

/** Static perch birds (spring + summer only). radius 0 → never moves. */
export const BIRD_PERCHES: readonly BirdCircle[] = [
  { cx: -6, cz: -10, radius: 0, y: 0.6, speed: 0, phase: 0.7 },
  { cx: 10, cz: -8, radius: 0, y: 0.6, speed: 0, phase: 1.9 },
]

/**
 * Number of birds visible in the given season: the seasonal flight
 * list plus the two perch groups for Spring and Summer only.
 * Winter = 2 (unchanged).
 */
export function birdCountForSeason(season: Season): number {
  const list = SEASONAL_BIRDS[season] ?? BIRD_CIRCLES
  if (season === 'spring' || season === 'summer') return list.length + BIRD_PERCHES.length
  return list.length
}
