import { BRIDGE, FLOWERS, GRASS_A, GRASS_B, PATH_A, PATH_B, WATER } from '../art/tiles'
import { BANK_BOTTOM, BANK_LEFT, BANK_RIGHT, BANK_TOP, type TileArt } from '../art/tiles'
import {
  BARREL,
  BENCH,
  BUSH,
  CRATE,
  FENCE,
  FLOWER_PATCH,
  LANTERN,
  MAILBOX,
  PINE,
  ROCK,
  ROUND_TREE,
  SAKURA,
  SIGN,
  WELL,
} from '../art/props'
import { drawBuilding } from './buildings'
import type { ObjectKind, TerrainId, World } from '../world/types'
import { TILE_SIZE } from '../world/types'

/**
 * Bakes the static world once into an offscreen canvas:
 * terrain → buildings → objects (painter-sorted by bottom edge).
 * Per frame the renderer only drawImage()s the visible slice — cheap.
 */

const OBJECT_ART: Record<ObjectKind, TileArt> = {
  pine: PINE,
  'round-tree': ROUND_TREE,
  sakura: SAKURA,
  bush: BUSH,
  rock: ROCK,
  lantern: LANTERN,
  fence: FENCE,
  sign: SIGN,
  mailbox: MAILBOX,
  well: WELL,
  crate: CRATE,
  barrel: BARREL,
  'flower-patch': FLOWER_PATCH,
  bench: BENCH,
}

function hash(n: number): number {
  let h = (n * 374761393) ^ 0x5bf03635
  h = (h ^ (h >>> 13)) * 1274126177
  return (h ^ (h >>> 16)) >>> 0
}

/** Renders string-art to a canvas (cached; optional horizontal flip). */
export function spriteCanvas(key: string, art: TileArt, flip = false): HTMLCanvasElement {
  const cacheKey = `${key}:${flip ? 'f' : 'n'}`
  const cached = spriteCache.get(cacheKey)
  if (cached) return cached

  const width = art.rows[0]?.length ?? 0
  const height = art.rows.length
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    for (let y = 0; y < height; y++) {
      const row = flip ? [...art.rows[y]].reverse().join('') : art.rows[y]
      for (let x = 0; x < row.length; x++) {
        const char = row[x]
        if (!char || char === ' ') continue
        const color = art.palette[char]
        if (!color) continue
        ctx.fillStyle = color
        ctx.fillRect(x, y, 1, 1)
      }
    }
  }
  spriteCache.set(cacheKey, canvas)
  return canvas
}

const spriteCache = new Map<string, HTMLCanvasElement>()

/** Horizontal flip via row reversal (no extra canvas transforms). */
export function flippedArt(art: TileArt): TileArt {
  return { ...art, rows: art.rows.map((row) => [...row].reverse().join('')) }
}

/* ------------------------------------------------------------------ */
/* Water autotiling: compose bank strips from the 4-bit land mask      */
/* ------------------------------------------------------------------ */

function stripCanvas(art: TileArt): HTMLCanvasElement {
  return spriteCanvas(`strip:${art.rows[0]?.length}x${art.rows.length}:${art.rows.join('')}`, art)
}

function waterCanvas(mask: number, bankTop: HTMLCanvasElement, bankBottom: HTMLCanvasElement, bankLeft: HTMLCanvasElement, bankRight: HTMLCanvasElement): HTMLCanvasElement {
  const key = `water:${mask}`
  const cached = spriteCache.get(key)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = TILE_SIZE
  canvas.height = TILE_SIZE
  const ctx = canvas.getContext('2d')
  if (ctx) {
    // Base water
    const base = spriteCanvas('tile:water', WATER)
    ctx.drawImage(base, 0, 0)
    // Land sides: N=1, E=2, S=4, W=8
    if (mask & 1) ctx.drawImage(bankTop, 0, 0)
    if (mask & 4) ctx.drawImage(bankBottom, 0, TILE_SIZE - bankBottom.height)
    if (mask & 8) ctx.drawImage(bankLeft, 0, 0)
    if (mask & 2) ctx.drawImage(bankRight, TILE_SIZE - bankRight.width, 0)
  }
  spriteCache.set(key, canvas)
  return canvas
}

/* ------------------------------------------------------------------ */
/* Static world bake                                                   */
/* ------------------------------------------------------------------ */

export interface WaterCell {
  tx: number
  ty: number
}

export interface BakedWorld {
  canvas: HTMLCanvasElement
  waterCells: WaterCell[]
}

function terrainAt(world: World, tx: number, ty: number): TerrainId | undefined {
  if (tx < 0 || ty < 0 || tx >= world.widthTiles || ty >= world.heightTiles) return undefined
  return world.terrain[ty * world.widthTiles + tx]
}

export function buildStaticWorld(world: World): BakedWorld {
  const canvas = document.createElement('canvas')
  canvas.width = world.widthPx
  canvas.height = world.heightPx
  const ctx = canvas.getContext('2d')
  if (!ctx) return { canvas, waterCells: [] }
  ctx.imageSmoothingEnabled = false

  const bankTop = stripCanvas(BANK_TOP)
  const bankBottom = stripCanvas(BANK_BOTTOM)
  const bankLeft = stripCanvas(BANK_LEFT)
  const bankRight = stripCanvas(BANK_RIGHT)

  const waterCells: WaterCell[] = []

  // --- 1. Terrain ---
  for (let ty = 0; ty < world.heightTiles; ty++) {
    for (let tx = 0; tx < world.widthTiles; tx++) {
      const terrain = terrainAt(world, tx, ty)
      const x = tx * TILE_SIZE
      const y = ty * TILE_SIZE
      switch (terrain) {
        case 'backdrop':
          break // transparent — far background shows through
        case 'grass':
          ctx.drawImage(spriteCanvas(hash(tx * 7 + ty * 13) % 3 === 0 ? 'tile:grass-b' : 'tile:grass-a', hash(tx * 7 + ty * 13) % 3 === 0 ? GRASS_B : GRASS_A), x, y)
          break
        case 'flowers':
          ctx.drawImage(spriteCanvas('tile:flowers', FLOWERS), x, y)
          break
        case 'path':
          ctx.drawImage(spriteCanvas(hash(tx * 31 + ty * 17) % 2 === 0 ? 'tile:path-a' : 'tile:path-b', hash(tx * 31 + ty * 17) % 2 === 0 ? PATH_A : PATH_B), x, y)
          break
        case 'bridge':
          ctx.drawImage(spriteCanvas('tile:bridge', BRIDGE), x, y)
          break
        case 'water': {
          let mask = 0
          const isLand = (t: TerrainId | undefined): boolean => t !== undefined && t !== 'water' && t !== 'bridge'
          if (isLand(terrainAt(world, tx, ty - 1))) mask |= 1
          if (isLand(terrainAt(world, tx + 1, ty))) mask |= 2
          if (isLand(terrainAt(world, tx, ty + 1))) mask |= 4
          if (isLand(terrainAt(world, tx - 1, ty))) mask |= 8
          // OOB neighbours count as water (river continues past the map edge)
          if (tx === 0) mask &= ~8
          if (tx === world.widthTiles - 1) mask &= ~2
          if (ty === 0) mask &= ~1
          if (ty === world.heightTiles - 1) mask &= ~4
          ctx.drawImage(waterCanvas(mask, bankTop, bankBottom, bankLeft, bankRight), x, y)
          waterCells.push({ tx, ty })
          break
        }
      }
    }
  }

  // --- 2. Buildings & objects, painter-sorted by bottom edge ---
  type Drawable = { bottom: number; draw: () => void }
  const drawables: Drawable[] = []

  for (const building of world.buildings) {
    drawables.push({
      bottom: (building.ty + building.th) * TILE_SIZE,
      draw: () => drawBuilding(ctx, building),
    })
  }

  for (const object of world.objects) {
    const art = OBJECT_ART[object.kind]
    if (!art) continue
    const w = art.rows[0]?.length ?? TILE_SIZE
    const h = art.rows.length
    const dx = object.tx * TILE_SIZE + Math.floor(TILE_SIZE / 2) - Math.floor(w / 2)
    const dy = (object.ty + 1) * TILE_SIZE - h
    const canvasSprite = spriteCanvas(`obj:${object.kind}`, art)
    drawables.push({
      bottom: (object.ty + 1) * TILE_SIZE,
      draw: () => ctx.drawImage(canvasSprite, dx, dy),
    })
  }

  drawables.sort((a, b) => a.bottom - b.bottom)
  for (const item of drawables) item.draw()

  return { canvas, waterCells }
}
