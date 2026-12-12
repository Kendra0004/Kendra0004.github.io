/**
 * Hoshimura sprite palette.
 * Warm, pastel 16-bit palette. Light source: top-left everywhere.
 * Outline colour is a warm dark brown — never pure black.
 */

export const PAL = {
  outline: '#3a2f28',
  outlineSoft: '#54463c',

  // Greens (foliage & grass)
  grassLight: '#b0dc95',
  grass: '#96c77e',
  grassDark: '#7db168',
  grassDeep: '#679c58',
  leafLight: '#8fc47a',
  leaf: '#6fae62',
  leafDark: '#549150',
  pineLight: '#68a35f',
  pine: '#4f8750',
  pineDark: '#3d6f42',

  // Sakura
  sakuraLight: '#fbdce6',
  sakura: '#f4b9cb',
  sakuraDark: '#e08fa9',

  // Earth & paths
  dirtLight: '#ecd7a8',
  dirt: '#dcc492',
  dirtDark: '#c4a975',
  dirtDeep: '#a98d5f',

  // Wood
  woodLight: '#e0bb8d',
  wood: '#c69a6a',
  woodDark: '#a37b52',
  woodDeep: '#7a5a3c',

  // Water
  waterLight: '#b3e4f5',
  water: '#84c9e8',
  waterDark: '#5fadd4',
  waterDeep: '#4a95bf',
  foam: '#e8f8fd',

  // Buildings
  plaster: '#f4ead6',
  plasterShade: '#e2d4ba',
  roof: '#5b6aa8',
  roofLight: '#7483c4',
  roofDark: '#47538c',
  roofWarm: '#b56464',
  roofWarmLight: '#cf7f78',
  roofWarmDark: '#94504f',
  stone: '#c3bbaf',
  stoneDark: '#a49b8e',
  stoneDeep: '#867d71',

  // Accents
  lantern: '#ffd98a',
  lanternDeep: '#f2b45f',
  red: '#c96f6f',
  redDark: '#a85555',
  indigo: '#3f4a8f',
  cream: '#fff6e6',
  white: '#fdfaf4',
  metal: '#8d8aa0',
  metalDark: '#63607a',
} as const

export type PaletteChar = string

/** Converts string-art rows into flat pixel data (RGBA). */
export function spriteToImageData(
  rows: string[],
  palette: Record<string, string>,
  width: number,
  height: number,
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    const row = rows[y] ?? ''
    for (let x = 0; x < width; x++) {
      const char = row[x]
      if (!char || char === ' ') continue
      const hex = palette[char]
      if (!hex) continue
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      const i = (y * width + x) * 4
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = 255
    }
  }
  return new ImageData(data, width, height)
}
