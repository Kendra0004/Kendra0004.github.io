/**
 * Village Hall ground plan (Phase 4 rebuild) — WORLD coordinates.
 *
 * Pure data, shared by the procedural fallback (VillageHall.tsx) and
 * the placement tests, so "what is rendered" and "what is asserted"
 * can never drift apart. The Blender master (`build_village_hall.py`)
 * builds to the same numbers: origin at the hall centre, entrance
 * facing +z (south), site position (0, −18.2).
 *
 * Layout facts (mapData): the village path row 9 runs at z −15…−14,
 * x −6…5; the vertical lane is x −2…−1, z −14…−8; neighbours are
 * cottage-a (x −14.75…−11.25, z −13.25…−9.75), the technology
 * centre (x ≥ 14) and the library (x ≤ −18).
 */

/** The hall is the village's largest massing. */
export const HALL_SIZE = { w: 12, d: 4.2, wallH: 3.9, base: 0.6 } as const

/** Root placement (matches the Blender SPEC position). */
export const HALL_POS: [number, number, number] = [0, 0, -18.2]

/** Wall box in world coords (foundation + walls + roof base). */
export const HALL_WALLS_RECT = {
  minX: -6,
  maxX: 6,
  minZ: -20.3, // back wall (north)
  maxZ: -16.1, // front wall (south)
} as const

/** Covered porch deck + edge slabs — stops ON the path edge, never
 *  past it (maxZ −15.0 = the north edge of path row 9). */
export const HALL_PORCH_RECT = {
  minX: -3.35,
  maxX: 3.35,
  minZ: -16.2,
  maxZ: -15.0,
} as const

/** Stone stair down to the path — deliberately ON row 9 (this is the
 *  one ground element allowed to touch the path). */
export const HALL_STEPS_RECT = {
  minX: -1.55,
  maxX: 1.55,
  minZ: -15.2,
  maxZ: -14.52,
} as const

/** Row-9 path tiles the stair occupies (walkers must avoid these). */
export const HALL_STAIR_TILES: readonly [number, number][] = [
  [34, 9],
  [35, 9],
  [36, 9],
  [37, 9],
]

/** Roof apex (GLB measured: ridge + cap ≈ 6.57). */
export const HALL_ROOF_TOP = 6.57
