import { describe, expect, it } from 'vitest'
import {
  BOAT_LINE,
  BOAT_SPEED,
  BIRD_CIRCLES,
  CAT_SPOT,
  RABBIT_SPOTS,
  WALKER_ROUTES,
  WALKER_ROUTE_IDS_SMALL,
  boatPosition,
  boatT,
  createWalkerState,
  isSmallScreen,
  routeGeom,
  routeTiles,
  sampleRoute,
  selectWalkerRoutes,
  stepWalker,
  tileCenter,
  tileTerrain,
} from './villagerRoutes'
import {
  HALL_PORCH_RECT,
  HALL_SIZE,
  HALL_STAIR_TILES,
  HALL_STEPS_RECT,
  HALL_WALLS_RECT,
} from '../buildings/hallSpec'
import { CHERRY_CANOPY_REACH, CHERRY_POSITION, MY_HOME_GLB_RECT } from '../buildings/homeSpec'
import { BUILDINGS } from '../world/mapData'

/**
 * Placement contract for the Phase 4 village life + rebuilds:
 *  - the enlarged hall keeps clear of every path (except its own
 *    deliberate stair landing) and every neighbour,
 *  - the cherry tree keeps a visible canopy gap from My Home and the
 *    cottage, on grass, off the paths,
 *  - walkers stay on path/bridge tiles, pairwise disjoint, and avoid
 *    the hall stair,
 *  - the boat stays in open water, clear of bridge and banks,
 *  - animals sit on grass outside every building footprint.
 */

/** Rect helpers (axis-aligned, world coords). */
function rectGap(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
): number {
  const dx = Math.max(a.minX - b.maxX, b.minX - a.maxX, 0)
  const dz = Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ, 0)
  return Math.hypot(dx, dz)
}

function pointRectGap(
  x: number,
  z: number,
  r: { minX: number; maxX: number; minZ: number; maxZ: number },
): number {
  const dx = Math.max(r.minX - x, x - r.maxX, 0)
  const dz = Math.max(r.minZ - z, z - r.maxZ, 0)
  return Math.hypot(dx, dz)
}

function overlaps(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
): boolean {
  return a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ
}

/** Rendered decorative-cottage rect (same maths as MassingBuildings). */
function cottageRect(tx: number, ty: number, tw: number, th: number) {
  const w = Math.max(4, tw - 2.5)
  const d = Math.max(3, th - 1.5)
  const cx = tx + tw / 2 - 36
  const cz = ty + th / 2 - 24
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 }
}

const PATH_CHARS = new Set(['#', 'b']) // path + bridge deck

describe('Village Hall placement (Phase 4 rebuild)', () => {
  it('is a landmark: bigger and taller than the old hall (9 × 3.6)', () => {
    expect(HALL_SIZE.w).toBeGreaterThanOrEqual(11)
    expect(HALL_SIZE.w * HALL_SIZE.d).toBeGreaterThan(45) // ≥ 12 × 4.2 = 50.4
    expect(HALL_SIZE.wallH).toBeGreaterThanOrEqual(3.5) // was 3.0
    expect(HALL_SIZE.w * HALL_SIZE.d).toBeGreaterThan(9 * 3.6 * 1.4)
  })

  it('walls never touch a path tile', () => {
    // Path rows near the hall: row 9 (z −15…−14) and the vertical
    // lane (x −2…−1, z −14…−8). The wall box stops north of both.
    expect(HALL_WALLS_RECT.maxZ).toBeLessThan(-15)
    expect(HALL_WALLS_RECT.minX).toBeLessThan(-2)
    expect(HALL_WALLS_RECT.maxX).toBeGreaterThan(-1) // spans the lane's x… but far north of it
    expect(HALL_WALLS_RECT.maxZ).toBeLessThan(-14)
  })

  it('porch ground stops on the path edge, never across it', () => {
    expect(HALL_PORCH_RECT.maxZ).toBeLessThanOrEqual(-15)
    expect(HALL_PORCH_RECT.maxZ).toBeGreaterThanOrEqual(-15.05) // apron meets the path
    expect(HALL_PORCH_RECT.minZ).toBeGreaterThan(HALL_WALLS_RECT.maxZ - 0.2)
  })

  it('the stair lands ON the path row and nowhere else', () => {
    expect(HALL_STEPS_RECT.minZ).toBeGreaterThanOrEqual(-15.25)
    expect(HALL_STEPS_RECT.maxZ).toBeLessThan(-14) // stops before the lane
    expect(HALL_STEPS_RECT.minX).toBeGreaterThanOrEqual(-6) // inside row 9 (x −6…5)
    expect(HALL_STEPS_RECT.maxX).toBeLessThanOrEqual(5)
  })

  it('keeps a clear gap to every neighbour', () => {
    const cottageA = cottageRect(20, 10, 6, 5) // west neighbour
    const tech = { minX: 14, maxX: 26, minZ: -15, maxZ: -8 } // east (tile rect)
    const library = { minX: -28, maxX: -18, minZ: -15, maxZ: -9 } // far west (tile rect)
    expect(rectGap(HALL_WALLS_RECT, cottageA)).toBeGreaterThanOrEqual(3)
    expect(rectGap(HALL_WALLS_RECT, tech)).toBeGreaterThanOrEqual(3)
    expect(rectGap(HALL_WALLS_RECT, library)).toBeGreaterThanOrEqual(3)
    expect(overlaps(HALL_WALLS_RECT, cottageA)).toBe(false)
    expect(overlaps(HALL_WALLS_RECT, tech)).toBe(false)
    expect(overlaps(HALL_WALLS_RECT, library)).toBe(false)
  })

  it('marks the stair tiles so walkers avoid them', () => {
    for (const [tx, ty] of HALL_STAIR_TILES) {
      expect(ty).toBe(9)
      expect(tx).toBeGreaterThanOrEqual(34)
      expect(tx).toBeLessThanOrEqual(37)
    }
  })
})

describe('Cherry tree separation (Phase 4 fix)', () => {
  it('keeps a visible canopy gap from the My Home roof', () => {
    const gap = pointRectGap(CHERRY_POSITION[0], CHERRY_POSITION[2], MY_HOME_GLB_RECT)
    expect(gap - CHERRY_CANOPY_REACH).toBeGreaterThanOrEqual(1)
  })

  it('keeps a gap from the western cottage', () => {
    const cottageA = cottageRect(20, 10, 6, 5)
    const gap = pointRectGap(CHERRY_POSITION[0], CHERRY_POSITION[2], cottageA)
    expect(gap - CHERRY_CANOPY_REACH).toBeGreaterThanOrEqual(0.8)
  })

  it('stands on grass, off every path and outside every footprint', () => {
    const tx = Math.floor(CHERRY_POSITION[0] + 36)
    const ty = Math.floor(CHERRY_POSITION[2] + 24)
    expect(tileTerrain(tx, ty)).toBe('.')
    for (const b of BUILDINGS) {
      const inside =
        tx >= b.tx && tx < b.tx + b.tw && ty >= b.ty && ty < b.ty + b.th
      expect(inside).toBe(false)
    }
  })
})

describe('Walker routes', () => {
  it('every route tile is path or bridge', () => {
    for (const route of WALKER_ROUTES) {
      for (const [tx, ty] of routeTiles(route.tiles)) {
        const ch = tileTerrain(tx, ty)
        expect(
          PATH_CHARS.has(ch),
          `${route.id} leaves the path at (${tx}, ${ty}) → '${ch}'`,
        ).toBe(true)
      }
    }
  })

  it('routes are pairwise disjoint (villagers can never collide)', () => {
    const seen = new Map<string, string>()
    for (const route of WALKER_ROUTES) {
      for (const key of routeTiles(route.tiles).map(([x, y]) => `${x},${y}`)) {
        const other = seen.get(key)
        // Corners appear twice within one route (its own polyline
        // overlaps at joints) — only CROSS-route sharing matters.
        if (other === route.id) continue
        expect(other, `tile ${key} shared by ${other} and ${route.id}`).toBeUndefined()
        seen.set(key, route.id)
      }
    }
  })

  it('no route crosses the hall stair zone on row 9', () => {
    const stair = new Set(HALL_STAIR_TILES.map(([x, y]) => `${x},${y}`))
    for (const route of WALKER_ROUTES) {
      for (const [tx, ty] of routeTiles(route.tiles)) {
        expect(stair.has(`${tx},${ty}`), `${route.id} crosses the stair at ${tx},${ty}`).toBe(false)
      }
    }
  })

  it('walk slowly, with brief end pauses', () => {
    for (const route of WALKER_ROUTES) {
      expect(route.speed).toBeGreaterThanOrEqual(0.6)
      expect(route.speed).toBeLessThanOrEqual(1.2)
      if (!route.loop) expect(route.pauseMs).toBeGreaterThanOrEqual(1000)
      expect(route.pauseMs).toBeLessThanOrEqual(4000)
    }
  })

  it('reduces to three routes on small screens', () => {
    expect(WALKER_ROUTES).toHaveLength(5)
    const small = selectWalkerRoutes(true)
    expect(small).toHaveLength(3)
    expect(small.map((r) => r.id)).toEqual([...WALKER_ROUTE_IDS_SMALL])
    expect(selectWalkerRoutes(false)).toHaveLength(5)
    expect(typeof isSmallScreen()).toBe('boolean')
  })

  it('stepWalker advances, pauses at the ends and turns around', () => {
    const route = WALKER_ROUTES.find((r) => r.id === 'hall-west')!
    const geom = routeGeom(route.tiles)
    const st = createWalkerState(0)
    // Walk until the first arrival at the far end.
    let t = 0
    while (st.dist < geom.length - 1e-9 && t < 120_000) {
      stepWalker(route, st, 0.1, t)
      t += 100
    }
    expect(st.dist).toBeCloseTo(geom.length, 3)
    expect(st.dir).toBe(-1) // about to head back
    // Still paused at the end during the pause window…
    const pausedAt = st.waitUntil
    expect(pausedAt).toBeGreaterThan(t)
    stepWalker(route, st, 0.1, pausedAt - 10)
    expect(st.dist).toBeCloseTo(geom.length, 3)
    // …then it walks back toward the start.
    stepWalker(route, st, 0.1, pausedAt + 10)
    expect(st.dir).toBe(-1)
    expect(st.dist).toBeLessThan(geom.length)
  })

  it('samples positions on the route centreline', () => {
    const route = WALKER_ROUTES.find((r) => r.id === 'hall-west')!
    const [ax] = tileCenter(30, 9)
    const [bx] = tileCenter(33, 9)
    const geom = routeGeom(route.tiles)
    const start = sampleRoute(geom.points, route.loop, 0)
    expect(start.x).toBeCloseTo(ax, 5)
    const end = sampleRoute(geom.points, route.loop, geom.length)
    expect(end.x).toBeCloseTo(bx, 5)
  })
})

describe('River boat', () => {
  it('runs down the middle of the river, east of the bridge', () => {
    expect(BOAT_LINE.z).toBeGreaterThan(12 + 0.5) // banks at z 12 / 16
    expect(BOAT_LINE.z).toBeLessThan(16 - 0.5)
    const hullHalf = 1.5
    expect(BOAT_LINE.fromX - hullHalf).toBeGreaterThan(1) // bridge ends at x 1
    expect(BOAT_LINE.toX + hullHalf).toBeLessThan(35) // stays on the map
    // Water tiles all along the line (row 37 = z 13…14).
    for (let x = Math.ceil(BOAT_LINE.fromX); x <= BOAT_LINE.toX; x++) {
      const ch = tileTerrain(Math.floor(x + 36), Math.floor(BOAT_LINE.z + 24))
      expect(ch === '~' || ch === 'b', `boat over '${ch}' at x ${x}`).toBe(true)
    }
  })

  it('drifts slowly and ping-pongs smoothly', () => {
    expect(BOAT_SPEED).toBeLessThanOrEqual(0.8)
    expect(boatT(0)).toBe(0)
    const span = BOAT_LINE.toX - BOAT_LINE.fromX
    expect(boatT(span)).toBeCloseTo(1, 6)
    expect(boatT(2 * span)).toBeCloseTo(0, 6)
    expect(boatPosition(0).x).toBeCloseTo(BOAT_LINE.fromX, 6)
    expect(boatPosition(span).x).toBeCloseTo(BOAT_LINE.toX, 6)
    expect(boatPosition(2 * span).x).toBeCloseTo(BOAT_LINE.fromX, 6)
  })
})

describe('Animal spots', () => {
  it('sit on grass, off paths and water', () => {
    const spots = [...RABBIT_SPOTS, CAT_SPOT]
    for (const [x, z] of spots) {
      const terrain = tileTerrain(Math.floor(x + 36), Math.floor(z + 24))
      expect(terrain, `animal at (${x}, ${z}) on '${terrain}'`).toBe('.')
    }
  })

  it('stay outside every building footprint (entrances stay clear)', () => {
    const rects = BUILDINGS.map((b) =>
      b.kind.startsWith('cottage')
        ? cottageRect(b.tx, b.ty, b.tw, b.th)
        : { minX: b.tx - 36, maxX: b.tx + b.tw - 36, minZ: b.ty - 24, maxZ: b.ty + b.th - 24 },
    )
    for (const [x, z] of [...RABBIT_SPOTS, CAT_SPOT]) {
      for (const r of rects) {
        const gap = pointRectGap(x, z, r)
        expect(gap, `animal (${x}, ${z}) too close to a building`).toBeGreaterThan(0.5)
      }
    }
  })

  it('birds circle above the tallest roof', () => {
    for (const b of BIRD_CIRCLES) {
      expect(b.y).toBeGreaterThan(7)
      expect(b.radius).toBeGreaterThan(5)
    }
  })
})
