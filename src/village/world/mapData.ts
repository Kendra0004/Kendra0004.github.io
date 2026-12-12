/**
 * ================= HOSHIMURA TILEMAP FORMAT =================
 *
 * The world is stored as data, fully separate from rendering:
 *
 *  1. MAP_ROWS  — ASCII terrain grid, one string per row, left→right.
 *     Legend:
 *       '.' grass        ',' flowery grass      '#' dirt path
 *       '~' water        'b' bridge deck
 *     Every row must be exactly MAP_WIDTH characters; MAP_HEIGHT rows.
 *     (Enforced by world.test.ts.)
 *
 *  2. OBJECTS  — static props/trees with tile coordinates.
 *     Border forest is generated procedurally (FOREST_BORDER) to keep
 *     the literal map readable.
 *
 *  3. BUILDINGS — footprints in tiles; rendering lives in buildings.ts,
 *     interaction anchors live in ../locations.ts.
 *
 * Coordinate space: 1 tile = 16 px (TILE_SIZE). World origin top-left.
 * =============================================================
 */

import {
  TILE_SIZE,
  type Building,
  type TerrainId,
  type World,
  type WorldObject,
} from './types'

export const MAP_WIDTH = 72
export const MAP_HEIGHT = 48

export const LEGEND: Record<string, TerrainId> = {
  ' ': 'backdrop', // transparent band — sky/mountains show through
  '.': 'grass',
  ',': 'flowers',
  '#': 'path',
  '~': 'water',
  b: 'bridge',
}

/* eslint-disable prettier/prettier -- hand-composed map rows; formatting would destroy alignment */
export const MAP_ROWS: string[] = [
  '                                                                        ', // 0
  '                                                                        ', // 1
  '                                                                        ', // 2
  '                                                                        ', // 3 backdrop (horizon line — border trees stand here)
  '........................................................................', // 4
  '............................................................,,..........', // 5
  '........................................................................', // 6
  '........,,..............................................................', // 7
  '........................................................................', // 8
  '..............................############..............................', // 9
  '..................................##....................................', // 10
  '..................................##....................................', // 11
  '..................................##....................................', // 12
  '..................................##....................................', // 13
  '..................................##....................................', // 14
  '............########..............##....................................', // 15
  '................#.................##................###############.....', // 16
  '................#...........################......................#.....', // 17
  '................#...........################......................#.....', // 18
  '................#...........################......................#.....', // 19
  '................###################################################.....', // 20
  '............................################......................#.....', // 21
  '............................################......................#.....', // 22
  '............................################......................#.....', // 23
  '..................................##.....#........................#.....', // 24
  '..................................##.....#........................#.....', // 25
  '..................................##.....#........................#.....', // 26
  '..................................##.....#........................#.....', // 27
  '............#######################......##########...............#.....', // 28
  '..................................##..................#############.....', // 29
  '....~~~~~~~~......................##....................................', // 30
  '....~~~~~~~~......................##....................................', // 31
  '....~~~~~~~~......................##....................................', // 32
  '....~~~~~~~~......................##....................................', // 33
  '....~~~~~~~~......................##....................................', // 34
  '....~~~~~~~~......................##....................................', // 35
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~bbbbb~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 36
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~bbbbb~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 37
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~bbbbb~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 38
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~bbbbb~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 39
  '..................................##....................................', // 40
  '..........,,......................##....................................', // 41
  '..................................##....................................', // 42
  '..................................##..............,,....................', // 43
  '..................................##....................................', // 44
  '....................,.............##....................................', // 45
  '..................................##....................................', // 46
  '..................................##....................................', // 47
]
/* eslint-enable prettier/prettier */

/* ------------------------------------------------------------------ */
/* Object placement                                                    */
/* ------------------------------------------------------------------ */

/** Procedural border forest: dense tree wall around the map edge. */
function forestBorder(): WorldObject[] {
  const trees: WorldObject[] = []
  const kinds = ['pine', 'round-tree', 'pine'] as const

  // North edge: one row of trees on the grass strip (row 3), leaving the
  // station vista (cols 26-45) open so the mountains stay visible.
  for (let tx = 0; tx < MAP_WIDTH; tx += 2) {
    if (tx >= 26 && tx <= 45) continue
    trees.push({ kind: kinds[(tx / 2) % 3], tx, ty: 3 })
  }

  // Side edges (rows 3-35 and 40-47; river rows 36-39 stay open).
  for (let ty = 3; ty < MAP_HEIGHT; ty++) {
    if (ty >= 36 && ty <= 39) continue
    trees.push({ kind: ty % 2 ? 'pine' : 'round-tree', tx: 0, ty })
    trees.push({ kind: ty % 2 ? 'round-tree' : 'pine', tx: 1, ty })
    trees.push({ kind: ty % 2 ? 'pine' : 'round-tree', tx: MAP_WIDTH - 2, ty })
    trees.push({ kind: ty % 2 ? 'round-tree' : 'pine', tx: MAP_WIDTH - 1, ty })
  }
  return trees
}

/** Hand-placed props: kept clear of paths, water and building footprints. */
export const PLACED_OBJECTS: WorldObject[] = [
  // Village square & street
  { kind: 'well', tx: 30, ty: 18 },
  { kind: 'lantern', tx: 27, ty: 18 },
  { kind: 'lantern', tx: 44, ty: 18 },
  { kind: 'lantern', tx: 33, ty: 11 },
  { kind: 'lantern', tx: 36, ty: 11 },
  { kind: 'lantern', tx: 33, ty: 31 },
  { kind: 'lantern', tx: 36, ty: 31 },
  { kind: 'lantern', tx: 33, ty: 42 },
  { kind: 'lantern', tx: 36, ty: 42 },
  { kind: 'bench', tx: 26, ty: 25 },
  { kind: 'bench', tx: 44, ty: 22 },

  // Sakura accents — scattered through the open fields
  { kind: 'sakura', tx: 30, ty: 14 },
  { kind: 'sakura', tx: 46, ty: 16 },
  { kind: 'sakura', tx: 12, ty: 29 },
  { kind: 'sakura', tx: 58, ty: 42 },
  { kind: 'sakura', tx: 20, ty: 41 },
  { kind: 'sakura', tx: 28, ty: 45 },
  { kind: 'sakura', tx: 14, ty: 7 },
  { kind: 'sakura', tx: 62, ty: 22 },
  { kind: 'sakura', tx: 44, ty: 44 },
  { kind: 'sakura', tx: 10, ty: 44 },

  // Evergreens / round trees
  { kind: 'pine', tx: 26, ty: 13 },
  { kind: 'round-tree', tx: 47, ty: 12 },
  { kind: 'pine', tx: 19, ty: 18 },
  { kind: 'round-tree', tx: 50, ty: 21 },
  { kind: 'pine', tx: 7, ty: 18 },
  { kind: 'round-tree', tx: 9, ty: 29 },
  { kind: 'pine', tx: 66, ty: 12 },
  { kind: 'round-tree', tx: 60, ty: 44 },
  { kind: 'pine', tx: 15, ty: 45 },
  { kind: 'round-tree', tx: 41, ty: 41 },
  { kind: 'pine', tx: 6, ty: 15 },
  { kind: 'round-tree', tx: 5, ty: 8 },
  { kind: 'pine', tx: 68, ty: 30 },
  { kind: 'round-tree', tx: 67, ty: 6 },

  // Flower garden (west, above the pond) with fence
  { kind: 'fence', tx: 3, ty: 23 },
  { kind: 'fence', tx: 4, ty: 23 },
  { kind: 'fence', tx: 5, ty: 23 },
  { kind: 'fence', tx: 6, ty: 23 },
  { kind: 'fence', tx: 7, ty: 23 },
  { kind: 'fence', tx: 8, ty: 23 },
  { kind: 'fence', tx: 9, ty: 23 },
  { kind: 'fence', tx: 10, ty: 23 },
  { kind: 'flower-patch', tx: 4, ty: 24 },
  { kind: 'flower-patch', tx: 7, ty: 25 },
  { kind: 'flower-patch', tx: 5, ty: 26 },
  { kind: 'flower-patch', tx: 9, ty: 27 },
  { kind: 'flower-patch', tx: 3, ty: 26 },

  // North-field fence line (countryside character, per the reference)
  { kind: 'fence', tx: 44, ty: 7 },
  { kind: 'fence', tx: 45, ty: 7 },
  { kind: 'fence', tx: 46, ty: 7 },
  { kind: 'fence', tx: 47, ty: 7 },
  { kind: 'fence', tx: 48, ty: 7 },
  { kind: 'fence', tx: 49, ty: 7 },

  // Props
  { kind: 'mailbox', tx: 51, ty: 27 },
  { kind: 'crate', tx: 64, ty: 29 },
  { kind: 'crate', tx: 65, ty: 30 },
  { kind: 'barrel', tx: 64, ty: 31 },
  { kind: 'sign', tx: 38, ty: 46 },
  { kind: 'rock', tx: 14, ty: 33 },
  { kind: 'rock', tx: 60, ty: 33 },
  { kind: 'rock', tx: 25, ty: 44 },
  { kind: 'rock', tx: 47, ty: 44 },
  { kind: 'bush', tx: 22, ty: 21 },
  { kind: 'bush', tx: 46, ty: 26 },
  { kind: 'bush', tx: 19, ty: 35 },
  { kind: 'bush', tx: 58, ty: 31 },
  { kind: 'bush', tx: 13, ty: 40 },
]

/** Buildings: six portfolio locations + two decorative cottages. */
export const BUILDINGS: Building[] = [
  { kind: 'station', tx: 30, ty: 4, tw: 12, th: 5 },
  { kind: 'library', tx: 8, ty: 9, tw: 10, th: 6 },
  { kind: 'tech-center', tx: 50, ty: 9, tw: 12, th: 7 },
  { kind: 'home', tx: 12, ty: 23, tw: 10, th: 5 },
  { kind: 'post-office', tx: 44, ty: 24, tw: 7, th: 4 },
  { kind: 'workshop', tx: 52, ty: 24, tw: 12, th: 5 },
  { kind: 'cottage-a', tx: 20, ty: 10, tw: 6, th: 5 },
  { kind: 'cottage-b', tx: 17, ty: 30, tw: 7, th: 5 },
]

/* ------------------------------------------------------------------ */
/* Parser                                                              */
/* ------------------------------------------------------------------ */

export function parseTerrain(rows: string[] = MAP_ROWS): TerrainId[] {
  if (rows.length !== MAP_HEIGHT) {
    throw new Error(`Map must have ${MAP_HEIGHT} rows, got ${rows.length}`)
  }
  const terrain: TerrainId[] = []
  rows.forEach((row, rowIndex) => {
    if (row.length !== MAP_WIDTH) {
      throw new Error(`Row ${rowIndex} must be ${MAP_WIDTH} chars, got ${row.length}`)
    }
    for (const char of row) {
      const id = LEGEND[char]
      if (!id) throw new Error(`Unknown terrain char '${char}' at row ${rowIndex}`)
      terrain.push(id)
    }
  })
  return terrain
}

/** Builds the render-ready world: terrain + objects + buildings. */
export function parseWorld(): World {
  return {
    widthTiles: MAP_WIDTH,
    heightTiles: MAP_HEIGHT,
    widthPx: MAP_WIDTH * TILE_SIZE,
    heightPx: MAP_HEIGHT * TILE_SIZE,
    terrain: parseTerrain(),
    objects: [...forestBorder(), ...PLACED_OBJECTS],
    buildings: BUILDINGS,
  }
}
