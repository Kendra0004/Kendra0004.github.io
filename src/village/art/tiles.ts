import { PAL } from './palette'

/**
 * Terrain tile string-art (16×16).
 * Chars map through the palette in palette.ts.
 * Two variants per ground type are alternated deterministically so
 * large fields never look tiled.
 */

export interface TileArt {
  rows: string[]
  palette: Record<string, string>
}

const grassPalette: Record<string, string> = {
  g: PAL.grass,
  l: PAL.grassLight,
  d: PAL.grassDark,
  s: PAL.grassDeep,
}

const dirtPalette: Record<string, string> = {
  p: PAL.dirt,
  l: PAL.dirtLight,
  d: PAL.dirtDark,
  k: PAL.dirtDeep,
}

const waterPalette: Record<string, string> = {
  w: PAL.water,
  l: PAL.waterLight,
  d: PAL.waterDark,
  e: PAL.waterDeep,
}

const flowerPalette: Record<string, string> = {
  ...grassPalette,
  f: PAL.white,
  p: PAL.sakura,
  y: PAL.lantern,
  r: PAL.red,
}

const woodPalette: Record<string, string> = {
  w: PAL.wood,
  l: PAL.woodLight,
  d: PAL.woodDark,
  k: PAL.woodDeep,
  o: PAL.outline,
}

export const GRASS_A: TileArt = {
  palette: grassPalette,
  rows: [
    'gggggggggggggggg',
    'gggdgggggglggggg',
    'gggggggdgggggggg',
    'gglggggggggdgggg',
    'ggggdggggggggggg',
    'gggggggglggggdgg',
    'gdgggggggggggggg',
    'ggggggdggggggggg',
    'ggglgggggggggggg',
    'gggggggggdgggggg',
    'gdggggggggggdggg',
    'gggggdgggggggggg',
    'gggggggglggggggg',
    'ggdggggggggggggg',
    'ggggggggggggdggg',
    'gggggggggggggggg',
  ],
}

export const GRASS_B: TileArt = {
  palette: grassPalette,
  rows: [
    'gggggggggggggggg',
    'ggggggggdggggggg',
    'gglggggggggggggd',
    'ggggggggggglgggg',
    'gdgggggggggggggg',
    'gggggdgggggggggg',
    'gggggggggggdgggg',
    'ggggggglgggggggg',
    'gggggggggggggdgg',
    'ggdggggggggggggg',
    'gggggggggggggggg',
    'gggggglggggggdgg',
    'gggggggggdgggggg',
    'gglggggggggggggg',
    'gggggggggggggggg',
    'ggggdggggggggggg',
  ],
}

export const FLOWERS: TileArt = {
  palette: flowerPalette,
  rows: [
    'gggggggggggggggg',
    'gggggggggggggggg',
    'ggppgggggggggggg',
    'ggppgggggggygggg',
    'ggggggggggyygpgg',
    'ggggggggggggppgg',
    'gggggffffffggggg',
    'gggggffffffggggg',
    'gggggggggggggggg',
    'gggggggggggggggg',
    'ggggggrrgggggggg',
    'ggggggrrgggggggg',
    'gggggggggggggggg',
    'gggdgggggggggggg',
    'gggggggggggglggg',
    'gggggggggggggggg',
  ],
}

export const PATH_A: TileArt = {
  palette: dirtPalette,
  rows: [
    'pppppppppppppppp',
    'plpppdpppppdpppp',
    'pppppppppppppppp',
    'pppdpppppppppppp',
    'ppppppppplpppdpp',
    'pppppppppppppppp',
    'pdpppppppppppppp',
    'ppppppdppppppppp',
    'ppppppppppppdppp',
    'pppppppppppppppp',
    'pplpppppdppppppp',
    'pppppppppppppppp',
    'pppppppppppppppl',
    'pppdpppppppppppp',
    'pppppppppppdpppp',
    'pppppppppppppppp',
  ],
}

export const PATH_B: TileArt = {
  palette: dirtPalette,
  rows: [
    'pppppppppppppppp',
    'ppppppplpppppppd',
    'pppppppppppppppp',
    'pppppppppppdpppp',
    'pdpppppppppppppp',
    'pppppppppppppppl',
    'pppppplppppppppp',
    'pppppppppppppppp',
    'pppppppppppplppp',
    'pppdpppppppppppp',
    'pppppppppppppppp',
    'ppppppppppppdppp',
    'plpppppppppppppp',
    'pppppppppppppppp',
    'pppppdpppppppppp',
    'pppppppppppppppp',
  ],
}

export const WATER: TileArt = {
  palette: waterPalette,
  rows: [
    'wwwwwwwwwwwwwwww',
    'wwwlwwwwwwwwwwww',
    'wwwwwwwlwwwwwwww',
    'wwwwwwwwwwwwlwww',
    'wwwwwwwwwwwwwwww',
    'wweewwwwwweewwww',
    'wwwwwwwwwwwwwwww',
    'wwwwlwwwwwwwwwww',
    'wwwwwwwwwlwwwwww',
    'wwwwwwwwwwwwwwwe',
    'wwwwwwwwwwwwwwww',
    'wwlwwwwwwlwwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwlwwwwwwwww',
    'wweewwwwwwwweeww',
    'wwwwwwwwwwwwwwww',
  ],
}

/**
 * Bridge deck: planks run east–west, guard rails on the east/west sides
 * (players cross the river north–south).
 */
const seamRow = 'kd' + 'd'.repeat(12) + 'dk'
const plankRow = (grain: string) => 'kd' + grain + 'dk'

export const BRIDGE: TileArt = {
  palette: woodPalette,
  rows: [
    plankRow('dddddddddddd'),
    plankRow('llllllllllll'),
    plankRow('lllwllllllll'),
    seamRow,
    plankRow('lwllllllllll'),
    plankRow('lllllllllwll'),
    plankRow('llllllllllll'),
    seamRow,
    plankRow('lllwllllllll'),
    plankRow('lllllllwllll'),
    plankRow('llllllllllll'),
    seamRow,
    plankRow('wlllllllllll'),
    plankRow('lllllllllwll'),
    plankRow('llllllllllll'),
    seamRow,
  ],
}

/**
 * Bank strips overlaid on water cells that touch land — composed at bake
 * time from the 4-bit land/neighbour mask (documented autotile scheme).
 * Char map: g grass, d grass shadow, p dirt, k dirt deep, f sand line, w water.
 */
const bankPalette: Record<string, string> = {
  g: PAL.grass,
  l: PAL.grassLight,
  d: PAL.grassDark,
  p: PAL.dirt,
  k: PAL.dirtDeep,
  f: PAL.dirtLight,
  w: PAL.water,
  e: PAL.waterDark,
}

export const BANK_TOP: TileArt = {
  palette: bankPalette,
  rows: [
    'gggggggggggggggg',
    'gggdgggggglggggg',
    'dddddddddddddddd',
    'kkkkkkkkkkkkkkkk',
    'ffffffffffffffff',
    'wwwwwwwwwwwwwwww',
  ],
}

export const BANK_BOTTOM: TileArt = {
  palette: bankPalette,
  rows: [
    'wwwwwwwwwwwwwwww',
    'ffffffffffffffff',
    'kkkkkkkkkkkkkkkk',
    'dddddddddddddddd',
    'gggdgggggglggggg',
    'gggggggggggggggg',
  ],
}

export const BANK_LEFT: TileArt = {
  palette: bankPalette,
  rows: [
    'gggggw',
    'gggggw',
    'gddggw',
    'dddddw',
    'kkkkkw',
    'fffffw',
    'fffffw',
    'kkkkkw',
    'dddddw',
    'gddggw',
    'gggggw',
    'gggggw',
    'gggggw',
    'gggggw',
    'gggggw',
    'gggggw',
  ],
}

export const BANK_RIGHT: TileArt = {
  palette: bankPalette,
  rows: [
    'wggggg',
    'wggggg',
    'wggddg',
    'wddddd',
    'wkkkkk',
    'wfffff',
    'wfffff',
    'wkkkkk',
    'wddddd',
    'wggddg',
    'wggggg',
    'wggggg',
    'wggggg',
    'wggggg',
    'wggggg',
    'wggggg',
  ],
}
