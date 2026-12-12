/**
 * The organic river — smooth, winding water geometry derived from the
 * tile map's river band WITHOUT changing MAP_ROWS (paths, walker
 * routes, the boat line and the bridge tiles all keep their data).
 *
 * The map's water is rows 36–39 (world z 12…16, full width) plus the
 * pond at cols 4–11 × rows 30–35 (world x −32…−25, z 6…12). Instead of
 * rendering those as rectangular tile quads, this module builds ONE
 * continuous water surface from smooth functions:
 *
 *  - `riverCenter(x)` / `riverHalfWidth(x)` — a gently wobbling
 *    centreline with varied width (no straight edges, no 90° corners),
 *  - banks are CLAMPED to the water band (z 12…13.4 north, 14.6…16
 *    south), so the river never floods a land tile that Scenery may
 *    have planted a tree on,
 *  - the banks are PINNED to z 12/16 across the bridge footprint
 *    (x −5…4) so the deck and railings still meet the water exactly,
 *  - the wiggle is damped across the boat's stretch (x 4…28) so the
 *    rowing boat at z 13.5 always has open water under its hull
 *    (HULL_D 1.0 → needs z 13…14),
 *  - the pond pushes south into the river and is clamped onto the
 *    river's north bank where they meet, so the two bodies read as one
 *    connected watercourse.
 *
 * Every function here is pure and deterministic — the orientation and
 * coverage tests derive from the same code the renderer uses.
 */

export interface RiverSample {
  x: number
  north: number
  south: number
}

export interface BankSpot {
  x: number
  z: number
}

export interface MeshData {
  positions: Float32Array
  indices: Uint32Array
}

/** Water spans past the map (±36) so no cut edge is ever visible. */
export const RIVER_X0 = -48
export const RIVER_X1 = 48
/** Undisturbed centreline — mid of map rows 36–39 (z 12…16). */
export const RIVER_BASE_Z = 14
/** The water band the banks may never leave (map rows 36–39). */
export const BAND_NORTH_MIN = 12
export const BAND_NORTH_MAX = 13.4
export const BAND_SOUTH_MIN = 14.6
export const BAND_SOUTH_MAX = 16
/** Water plane height + maximum wave displacement (renderer + tests). */
export const WATER_SURFACE_Y = 0.05
export const WATER_WAVE_AMPLITUDE = 0.028

/** Bridge footprint in world x — banks pinned to the deck here. */
const BRIDGE_X0 = -5
const BRIDGE_X1 = 4
/** The boat's run (BOAT_LINE x 5.5…25.5, z 13.5) — damped wiggle. */
const BOAT_X0 = 4
const BOAT_X1 = 28

/** Pond centre/radii — inside map cols 4–11 × rows 30–35. */
export const POND = { cx: -28.5, cz: 9, rx: 3.1, rz: 2.6 } as const
/** Southward push that carries the pond into the river band. */
export const POND_SOUTH_PUSH = 1.6

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
/** Smoothstep — zero slope at both ends, so every taper is C1 (no kinks). */
const smooth = (t: number) => t * t * (3 - 2 * t)

/** 1 away from the bridge, 0 across the deck footprint (banks pinned). */
function bridgeTaper(x: number): number {
  const d = x < BRIDGE_X0 ? BRIDGE_X0 - x : x > BRIDGE_X1 ? x - BRIDGE_X1 : 0
  return smooth(clamp01(d / 3))
}

/** 1 normally, 0.2 across the boat's stretch (room to row). */
function boatTaper(x: number): number {
  const d = x < BOAT_X0 ? BOAT_X0 - x : x > BOAT_X1 ? x - BOAT_X1 : 0
  return 0.2 + 0.8 * smooth(clamp01(d / 4))
}

/** Centreline drift — two slow sine bands, ±1.6 units before damping. */
function wobble(x: number): number {
  return Math.sin(x * 0.13 + 1.1) * 1.1 + Math.sin(x * 0.31 + 4.2) * 0.5
}

/** Half-width drift — ±0.48, so the river visibly narrows and widens. */
function widthWobble(x: number): number {
  return Math.sin(x * 0.19 + 2.4) * 0.3 + Math.sin(x * 0.41 + 0.7) * 0.18
}

export function riverCenter(x: number): number {
  return RIVER_BASE_Z + wobble(x) * 0.55 * bridgeTaper(x) * boatTaper(x)
}

export function riverHalfWidth(x: number): number {
  return 2 + widthWobble(x) * bridgeTaper(x) * boatTaper(x)
}

/** North bank z at world x (smaller z = north) — clamped to the band. */
export function riverNorth(x: number): number {
  return clamp(riverCenter(x) - riverHalfWidth(x), BAND_NORTH_MIN, BAND_NORTH_MAX)
}

/** South bank z at world x — clamped to the band. */
export function riverSouth(x: number): number {
  return clamp(riverCenter(x) + riverHalfWidth(x), BAND_SOUTH_MIN, BAND_SOUTH_MAX)
}

/** Dense north/south bank samples along the river. */
export function riverSamples(step = 0.4): RiverSample[] {
  const out: RiverSample[] = []
  for (let x = RIVER_X0; x <= RIVER_X1 + 1e-9; x += step) {
    out.push({ x, north: riverNorth(x), south: riverSouth(x) })
  }
  return out
}

/**
 * Pond outline — a closed organic loop inside its tiles. The south
 * arc is pushed into the river band and clamped onto the river's
 * north bank, so the two bodies share an edge instead of fighting in
 * depth; `onRiver` marks those points (the shore strip defers to the
 * river's own shoreline there).
 */
export interface PondPoint {
  x: number
  z: number
  onRiver: boolean
}

export function pondOutline(segments = 48): PondPoint[] {
  const ring: PondPoint[] = []
  for (let i = 0; i < segments; i++) {
    const th = (i / segments) * Math.PI * 2
    const wob = 1 + 0.07 * Math.sin(3 * th + 1) + 0.05 * Math.sin(5 * th + 2)
    const sinTh = Math.sin(th)
    const x = POND.cx + Math.cos(th) * POND.rx * wob
    let z = POND.cz + sinTh * POND.rz * wob + (sinTh > 0 ? POND_SOUTH_PUSH * sinTh : 0)
    const bank = riverNorth(x)
    const onRiver = z > bank
    ring.push({ x, z: onRiver ? bank : z, onRiver })
  }

  // The south arc is clamped flat onto the river bank, which leaves a
  // hard corner where the arc leaves the bank. Cut each of those two
  // corners (one Chaikin step) so the pond meets the river in a smooth
  // confluence — both new points stay at or north of the bank, so the
  // one shared water edge never cracks and never overlaps.
  const out: PondPoint[] = []
  for (let i = 0; i < ring.length; i++) {
    const prev = ring[(i + ring.length - 1) % ring.length]
    const cur = ring[i]
    const next = ring[(i + 1) % ring.length]
    if (cur.onRiver === prev.onRiver && cur.onRiver === next.onRiver) {
      out.push(cur)
      continue
    }
    for (const toward of [prev, next]) {
      const x = cur.x * 0.75 + toward.x * 0.25
      const z = cur.z * 0.75 + toward.z * 0.25
      out.push({ x, z, onRiver: z >= riverNorth(x) - 1e-6 })
    }
  }
  return out
}

/** Grid strip between the two banks — the river surface. */
export function buildRiverGeometry(step = 0.4, across = 10): MeshData {
  const samples = riverSamples(step)
  const cols = samples.length
  const positions = new Float32Array(cols * (across + 1) * 3)
  let p = 0
  for (const s of samples) {
    for (let j = 0; j <= across; j++) {
      const t = j / across
      positions[p++] = s.x
      positions[p++] = 0
      positions[p++] = s.north + (s.south - s.north) * t
    }
  }
  const indices: number[] = []
  for (let i = 0; i < cols - 1; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j
      const b = a + across + 1
      // Winding: normals point +Y (up).
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  return { positions, indices: new Uint32Array(indices) }
}

/** Radial fan for the pond. */
export function buildPondGeometry(rings = 6, segments = 48): MeshData {
  const outline = pondOutline(segments)
  const n = outline.length
  const positions = new Float32Array((1 + rings * n) * 3)
  let p = 0
  positions[p++] = POND.cx
  positions[p++] = 0
  positions[p++] = POND.cz
  for (let j = 1; j <= rings; j++) {
    const f = j / rings
    for (let i = 0; i < n; i++) {
      const o = outline[i]
      positions[p++] = POND.cx + (o.x - POND.cx) * f
      positions[p++] = 0
      positions[p++] = POND.cz + (o.z - POND.cz) * f
    }
  }
  const indices: number[] = []
  for (let i = 0; i < n; i++) {
    indices.push(0, 1 + ((i + 1) % n), 1 + i)
  }
  for (let j = 1; j < rings; j++) {
    const inner = 1 + (j - 1) * n
    const outer = 1 + j * n
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n
      indices.push(inner + i, outer + i2, outer + i)
      indices.push(inner + i, inner + i2, outer + i2)
    }
  }
  return { positions, indices: new Uint32Array(indices) }
}

/**
 * The subtle shoreline — a narrow damp-earth strip hugging the river
 * banks and the pond rim (the pond's river-clamped arc is skipped:
 * the river's own strip covers that seam).
 */
export function buildShoreGeometry(step = 0.4, width = 0.32): MeshData {
  const samples = riverSamples(step)
  const positions: number[] = []
  const indices: number[] = []

  const strip = (inner: { x: number; z: number }[], outer: { x: number; z: number }[]) => {
    const base = positions.length / 3
    for (let i = 0; i < inner.length; i++) {
      positions.push(inner[i].x, 0, inner[i].z, outer[i].x, 0, outer[i].z)
    }
    for (let i = 0; i < inner.length - 1; i++) {
      const a = base + i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }

  strip(
    samples.map((s) => ({ x: s.x, z: s.north })),
    samples.map((s) => ({ x: s.x, z: s.north - width })),
  )
  strip(
    samples.map((s) => ({ x: s.x, z: s.south })),
    samples.map((s) => ({ x: s.x, z: s.south + width })),
  )

  // Pond rim — only points not clamped onto the river bank, emitted
  // as contiguous runs so the skipped arc never gets a span across it.
  const outline = pondOutline(48)
  const emitRim = (run: PondPoint[]) => {
    if (run.length < 2) return
    const base = positions.length / 3
    for (const o of run) {
      const dx = o.x - POND.cx
      const dz = o.z - POND.cz
      const len = Math.hypot(dx, dz) || 1
      positions.push(o.x, 0, o.z)
      positions.push(o.x + (dx / len) * width, 0, o.z + (dz / len) * width)
    }
    for (let i = 0; i < run.length - 1; i++) {
      const a = base + i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  let run: PondPoint[] = []
  for (let i = 0; i < outline.length; i++) {
    const o = outline[i]
    const prev = outline[(i + outline.length - 1) % outline.length]
    if (o.onRiver || prev.onRiver) {
      emitRim(run)
      run = []
    } else {
      run.push(o)
    }
  }
  emitRim(run)

  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) }
}

/** Seeded mulberry32 — stable scatter across renders. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Reeds and pebbles hug the REAL bank curve now (not the old tile
 * mask): sampled along both banks with a restrained density, minus
 * the bridge footprint (the deck owns that edge) and minus any spot
 * the pond's connection covers.
 */
export function riverBankSpots(): BankSpot[] {
  const rand = mulberry32(424)
  const spots: BankSpot[] = []
  const inPond = (x: number, z: number) => {
    const nx = (x - POND.cx) / (POND.rx * 1.25)
    const nz = (z - POND.cz) / (POND.rz * 1.6)
    return nx * nx + nz * nz <= 1
  }
  /** Reeds/pebbles must sit on dry ground, clear of both banks. */
  const dry = (x: number, z: number) =>
    z < riverNorth(x) - 0.04 || z > riverSouth(x) + 0.04
  for (let x = -40; x <= 40; x += 1.1) {
    if (x > BRIDGE_X0 - 0.5 && x < BRIDGE_X1 + 0.5) continue
    for (const side of [-1, 1] as const) {
      if (rand() > 0.55) continue
      const bank = side < 0 ? riverNorth(x) : riverSouth(x)
      const z = bank + side * (0.12 + rand() * 0.2)
      if (side < 0 && inPond(x, z)) continue
      const spot = { x: x + (rand() - 0.5) * 0.5, z }
      if (!dry(spot.x, spot.z)) continue
      spots.push(spot)
    }
  }
  const outline = pondOutline(48)
  for (const o of outline) {
    if (o.onRiver) continue
    if (rand() > 0.4) continue
    const dx = o.x - POND.cx
    const dz = o.z - POND.cz
    const len = Math.hypot(dx, dz) || 1
    const out = 0.12 + rand() * 0.2
    const spot = { x: o.x + (dx / len) * out, z: o.z + (dz / len) * out }
    if (!dry(spot.x, spot.z)) continue
    spots.push(spot)
  }
  return spots
}
