import { PAL } from './palette'
import { Pix } from './pix'
import type { TileArt } from './tiles'

/**
 * Object/prop sprites. Art is anchored bottom-centre on its map tile:
 * the bottom row of the sprite aligns with the bottom edge of the tile.
 *
 * Organic shapes are generated deterministically (stable bakes, no
 * Math.random); structured props are composed with the Pix builder.
 */

/** Deterministic hash for texture speckles. */
function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635
  h = (h ^ (h >>> 13)) * 1274126177
  return (h ^ (h >>> 16)) >>> 0
}

type ArtBuilder = (x: number, y: number) => string | undefined

function build(
  width: number,
  height: number,
  at: ArtBuilder,
  palette: Record<string, string>,
): TileArt {
  const rows: string[] = []
  for (let y = 0; y < height; y++) {
    let row = ''
    for (let x = 0; x < width; x++) row += at(x, y) ?? ' '
    rows.push(row)
  }
  return { rows, palette }
}

/* ------------------------------------------------------------------ */
/* Pine tree (24 × 32)                                                 */
/* ------------------------------------------------------------------ */

export const PINE: TileArt = build(
  24,
  32,
  (x, y) => {
    if (y >= 26) {
      if (x < 10 || x > 13) return undefined
      return x === 13 ? 'k' : 't'
    }
    const tiers = [
      { top: 0, bottom: 9, max: 5 },
      { top: 8, bottom: 18, max: 8 },
      { top: 16, bottom: 26, max: 11 },
    ]
    for (const tier of tiers) {
      if (y < tier.top || y > tier.bottom) continue
      const progress = (y - tier.top) / (tier.bottom - tier.top)
      const half = Math.max(1, Math.round(1 + progress * tier.max))
      const left = 12 - half
      const right = 12 + half
      if (x < left || x > right) continue
      if (x === left || x === right) return 'o'
      if (y === tier.bottom && (x - left) % 4 === 0) return 'o'
      if (x - left <= 2) return 'l'
      if (right - x <= 1) return 'd'
      if (hash(x, y) % 11 === 0) return 'd'
      return 'p'
    }
    return undefined
  },
  { o: PAL.outline, p: PAL.pine, l: PAL.pineLight, d: PAL.pineDark, t: PAL.wood, k: PAL.woodDeep },
)

/* ------------------------------------------------------------------ */
/* Round deciduous tree (24 × 30)                                      */
/* ------------------------------------------------------------------ */

export const ROUND_TREE: TileArt = build(
  24,
  30,
  (x, y) => {
    if (y >= 20) {
      if (x < 10 || x > 13) return undefined
      return x === 13 ? 'k' : 't'
    }
    const cx = 12
    const cy = 10
    const rx = 11
    const ry = 10
    const dx = (x - cx) / rx
    const dy = (y - cy) / ry
    const dist = dx * dx + dy * dy
    if (dist > 1) return undefined
    const halfW = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy)))
    if (dist > 0.74 && (x === cx - halfW || x === cx + halfW)) return 'o'
    if (y === 0 || y === 19) return 'o'
    const light = x - cx + (y - cy) < -4
    const dark = x - cx + (y - cy) > 5
    const speck = hash(x, y) % 7
    if (light) return 'l'
    if (dark || speck === 0) return 'd'
    if (speck === 1) return 'l'
    return 'g'
  },
  { o: PAL.outline, g: PAL.leaf, l: PAL.leafLight, d: PAL.leafDark, t: PAL.wood, k: PAL.woodDeep },
)

/* ------------------------------------------------------------------ */
/* Cherry blossom tree (26 × 32)                                       */
/* ------------------------------------------------------------------ */

export const SAKURA: TileArt = build(
  26,
  32,
  (x, y) => {
    if (y >= 22) {
      if (x >= 11 && x <= 14) return x === 14 ? 'k' : 't'
      if (y >= 14 && y <= 20 && x >= 17 && x <= 21 && x - 17 <= 20 - y) return 't'
      return undefined
    }
    const cx = 13
    const cy = 10
    const rx = 12
    const ry = 11
    const dx = (x - cx) / rx
    const dy = (y - cy) / ry
    const dist = dx * dx + dy * dy
    if (dist > 1) return undefined
    if (Math.abs(dist - 1) < 0.16) return 'o'
    const speck = hash(x + 5, y + 3) % 9
    if (speck === 0) return 'f'
    if (speck === 1 || speck === 2) return 'd'
    if (x - cx + (y - cy) < -5) return 'l'
    return 's'
  },
  {
    o: PAL.outlineSoft,
    s: PAL.sakura,
    l: PAL.sakuraLight,
    d: PAL.sakuraDark,
    f: PAL.white,
    t: PAL.wood,
    k: PAL.woodDeep,
  },
)

/* ------------------------------------------------------------------ */
/* Bush (16 × 12)                                                      */
/* ------------------------------------------------------------------ */

export const BUSH: TileArt = build(
  16,
  12,
  (x, y) => {
    const hump = (cx: number, cy: number, r: number): number | undefined => {
      const d = ((x - cx) / r) ** 2 + ((y - cy) / (r - 1)) ** 2
      return d <= 1 ? d : undefined
    }
    const d = hump(5, 6, 5) ?? hump(11, 7, 5)
    if (d === undefined) return undefined
    if (d > 0.72) return 'o'
    if (x - 8 + (y - 6) < -3) return 'l'
    if (hash(x, y) % 8 === 0) return 'd'
    return 'g'
  },
  { o: PAL.outline, g: PAL.leaf, l: PAL.leafLight, d: PAL.leafDark },
)

/* ------------------------------------------------------------------ */
/* Rock (14 × 11)                                                      */
/* ------------------------------------------------------------------ */

export const ROCK: TileArt = build(
  14,
  11,
  (x, y) => {
    const dx = (x - 6.5) / 6.5
    const dy = (y - 5.5) / 5.5
    const dist = dx * dx + dy * dy
    if (dist > 1) return undefined
    if (dist > 0.72) return 'o'
    if (y === 10) return 'k'
    if (x - 6 + (y - 5) < -3) return 'l'
    if (x - 6 + (y - 5) > 3) return 'd'
    return 's'
  },
  { o: PAL.outline, s: PAL.stone, l: '#d6cfc4', d: PAL.stoneDark, k: PAL.stoneDeep },
)

/* ------------------------------------------------------------------ */
/* Flower patch (16 × 10)                                              */
/* ------------------------------------------------------------------ */

export const FLOWER_PATCH: TileArt = build(
  16,
  10,
  (x, y) => {
    if (y >= 6) return hash(x, y) % 5 === 0 ? 'd' : 'g'
    const stems = [2, 6, 9, 13]
    if (stems.includes(x) && y >= 3) return 's'
    const blooms: Record<number, string> = { 2: 'p', 6: 'y', 9: 'f', 13: 'r' }
    if (y < 3 && blooms[x]) return blooms[x]
    if (y < 3 && (x === 1 || x === 7 || x === 14) && hash(x, y) % 3 === 0) return 'p'
    return undefined
  },
  {
    g: PAL.grass,
    d: PAL.grassDark,
    s: PAL.grassDeep,
    p: PAL.sakura,
    y: PAL.lantern,
    f: PAL.white,
    r: PAL.red,
  },
)

/* ------------------------------------------------------------------ */
/* Structured props (Pix builder)                                      */
/* ------------------------------------------------------------------ */

const stonePalette: Record<string, string> = {
  o: PAL.outline,
  s: PAL.stone,
  d: PAL.stoneDark,
  k: PAL.stoneDeep,
  g: PAL.lantern,
  e: PAL.lanternDeep,
  w: PAL.wood,
  l: PAL.woodLight,
  r: PAL.roof,
  m: PAL.metal,
}

/** Stone tōrō lantern (12 × 24). */
export const LANTERN: TileArt = (() => {
  const p = new Pix(12, 24)
  // Finial
  p.rect(5, 0, 2, 1, 'o')
  p.rect(4, 1, 4, 1, 'o')
  // Roof (widening eaves)
  for (let y = 2; y <= 6; y++) {
    const half = y - 1
    p.rect(6 - half, y, half * 2, 1, 's')
    p.set(6 - half, y, 'o')
    p.set(5 + half, y, 'o')
  }
  p.rect(0, 7, 12, 1, 'd')
  p.set(0, 7, 'o')
  p.set(11, 7, 'o')
  // Light chamber
  p.box(2, 8, 8, 6, 's', 'o')
  p.rect(3, 9, 6, 4, 'o')
  p.rect(4, 10, 4, 2, 'g')
  p.set(5, 10, 'e')
  p.set(6, 11, 'e')
  // Shelf, shaft, base
  p.rect(1, 14, 10, 1, 'd')
  p.set(0, 14, 'o')
  p.set(11, 14, 'o')
  p.box(4, 15, 4, 5, 's', 'o')
  p.rect(3, 20, 6, 1, 's')
  p.rect(2, 21, 8, 1, 's')
  p.rect(1, 22, 10, 1, 'd')
  p.rect(0, 23, 12, 1, 'o')
  return p.toArt(stonePalette)
})()

/** Fence section (16 × 14) — designed to tile horizontally. */
export const FENCE: TileArt = (() => {
  const p = new Pix(16, 14)
  for (const postX of [1, 12]) {
    p.box(postX, 0, 3, 14, 'w', 'o')
    p.vline(postX + 1, 1, 12, 'l')
  }
  p.rect(4, 4, 8, 1, 'w')
  p.rect(4, 5, 8, 1, 'd')
  p.rect(4, 8, 8, 1, 'w')
  p.rect(4, 9, 8, 1, 'd')
  return p.toArt({ o: PAL.outline, w: PAL.wood, l: PAL.woodLight, d: PAL.woodDark })
})()

/** Wooden signpost (14 × 18). */
export const SIGN: TileArt = (() => {
  const p = new Pix(14, 18)
  p.box(0, 0, 14, 7, 'w', 'o')
  p.box(2, 2, 10, 3, 'd', 'o')
  p.rect(4, 3, 6, 1, 'l')
  p.box(5, 7, 4, 10, 'w', 'o')
  p.vline(6, 8, 15, 'l')
  p.rect(3, 17, 8, 1, 'o')
  return p.toArt({ o: PAL.outline, w: PAL.wood, l: PAL.woodLight, d: PAL.woodDark })
})()

/** Post box (10 × 14). */
export const MAILBOX: TileArt = (() => {
  const p = new Pix(10, 14)
  p.box(1, 0, 8, 5, 'r', 'o')
  p.rect(3, 2, 4, 1, 'k')
  p.box(4, 6, 2, 6, 'w', 'o')
  p.rect(2, 12, 6, 1, 'o')
  p.rect(1, 13, 8, 1, 'o')
  return p.toArt({ o: PAL.outline, r: PAL.red, k: PAL.metalDark, w: PAL.wood })
})()

/** Village well (22 × 20). */
export const WELL: TileArt = (() => {
  const p = new Pix(22, 20)
  // Gable roof
  for (let y = 0; y <= 4; y++) {
    const half = 2 + y * 2
    p.rect(11 - half, y, half * 2, 1, 'r')
    p.set(11 - half, y, 'o')
    p.set(10 + half, y, 'o')
  }
  p.rect(1, 5, 20, 1, 'd')
  p.set(0, 5, 'o')
  p.set(21, 5, 'o')
  // Posts, beam, rope, bucket
  p.box(4, 6, 2, 8, 'w', 'o')
  p.box(16, 6, 2, 8, 'w', 'o')
  p.rect(6, 6, 10, 1, 'l')
  p.rect(10, 7, 2, 2, 'k')
  p.box(9, 9, 4, 2, 'w', 'o')
  // Stone ring with water
  p.box(1, 14, 20, 6, 's', 'o')
  p.rect(3, 15, 16, 3, 'g')
  p.rect(3, 15, 16, 1, 'm')
  p.rect(3, 18, 16, 1, 'd')
  return p.toArt(stonePalette)
})()

/** Wooden crate (14 × 14). */
export const CRATE: TileArt = (() => {
  const p = new Pix(14, 14)
  p.box(0, 0, 14, 14, 'w', 'o')
  for (let i = 1; i < 13; i++) {
    p.set(i, i, 'd')
    p.set(13 - i, i, 'd')
  }
  p.rect(1, 1, 12, 1, 'l')
  return p.toArt({ o: PAL.outline, w: PAL.wood, l: PAL.woodLight, d: PAL.woodDark })
})()

/** Barrel (14 × 16). */
export const BARREL: TileArt = (() => {
  const p = new Pix(14, 16)
  const spans: Array<[number, number]> = []
  for (let y = 0; y < 16; y++) {
    let inset = 1
    if (y <= 1) inset = 4 - y // 3,2
    else if (y >= 14) inset = y - 13 // 1,2... top/bottom narrower
    if (y <= 1) inset = y === 0 ? 3 : 2
    else if (y >= 14) inset = y === 15 ? 3 : 2
    else inset = 1
    spans.push([inset, 13 - inset])
  }
  spans.forEach(([x1, x2], y) => {
    p.rect(x1, y, x2 - x1 + 1, 1, 'w')
    p.set(x1, y, 'o')
    p.set(x2, y, 'o')
    if (y === 0 || y === 15) p.rect(x1, y, x2 - x1 + 1, 1, 'o')
    else {
      p.rect(x1 + 1, y, 1, 1, 'l')
      p.set(x2 - 1, y, 'd')
    }
    if (y === 4 || y === 5 || y === 10 || y === 11) p.rect(x1 + 1, y, x2 - x1, 1, 'm')
  })
  return p.toArt({ o: PAL.outline, w: PAL.wood, l: PAL.woodLight, d: PAL.woodDark, m: PAL.metal })
})()

/** Park bench (24 × 12). */
export const BENCH: TileArt = (() => {
  const p = new Pix(24, 12)
  p.box(1, 0, 22, 4, 'w', 'o')
  p.rect(2, 1, 20, 1, 'l')
  p.rect(2, 2, 20, 1, 'd')
  p.rect(0, 4, 24, 2, 'w')
  p.rect(0, 4, 24, 1, 'o')
  p.rect(0, 5, 24, 1, 'd')
  p.set(0, 6, 'o')
  p.set(23, 6, 'o')
  p.box(3, 7, 2, 5, 'd', 'o')
  p.box(19, 7, 2, 5, 'd', 'o')
  return p.toArt({ o: PAL.outline, w: PAL.wood, l: PAL.woodLight, d: PAL.woodDark })
})()
