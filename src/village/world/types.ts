/**
 * Core world types for the Phase 2 tilemap engine.
 * Map data, rendering and entities all speak these types — nothing
 * redefines coordinates or tile shapes elsewhere.
 */

/** Logical viewport — unchanged from Phase 1 (pixel-scaling contract). */
export const LOGICAL_WIDTH = 480
export const LOGICAL_HEIGHT = 270

/** Tile size in logical pixels. All art uses this grid. */
export const TILE_SIZE = 16

/** Integer pixel position in world space. */
export interface Vec2 {
  x: number
  y: number
}

/** Axis-aligned rectangle in world pixels (hotspots, building footprints). */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Camera state: top-left of the viewport in world pixels + zoom. */
export interface Camera {
  x: number
  y: number
  /** Viewport zoom: 1 = normal, <1 = zoomed out (village overview). */
  zoom: number
}

/** Terrain cell values produced by the map parser. */
export type TerrainId = 'grass' | 'flowers' | 'path' | 'water' | 'bridge' | 'backdrop'

/** Static object kinds placed on the map (trees, lanterns, props). */
export type ObjectKind =
  | 'pine'
  | 'sakura'
  | 'round-tree'
  | 'bush'
  | 'rock'
  | 'lantern'
  | 'fence'
  | 'sign'
  | 'mailbox'
  | 'well'
  | 'crate'
  | 'barrel'
  | 'flower-patch'
  | 'bench'

export interface WorldObject {
  kind: ObjectKind
  /** Top-left tile coordinates. */
  tx: number
  ty: number
}

/** Building kinds — six interactive locations plus decorative cottages. */
export type BuildingKind =
  | 'home'
  | 'library'
  | 'tech-center'
  | 'workshop'
  | 'station'
  | 'post-office'
  | 'cottage-a'
  | 'cottage-b'

export interface Building {
  kind: BuildingKind
  /** Footprint in tiles. */
  tx: number
  ty: number
  tw: number
  th: number
}

/** Fully parsed, render-ready world. */
export interface World {
  widthTiles: number
  heightTiles: number
  widthPx: number
  heightPx: number
  /** Row-major terrain, length = widthTiles * heightTiles. */
  terrain: TerrainId[]
  objects: WorldObject[]
  buildings: Building[]
}

export function tileToPx(tx: number, ty: number): Vec2 {
  return { x: tx * TILE_SIZE, y: ty * TILE_SIZE }
}

export function pxToTile(x: number, y: number): Vec2 {
  return { x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) }
}
