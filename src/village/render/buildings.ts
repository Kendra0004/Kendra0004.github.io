import { PAL } from '../art/palette'
import type { Building, BuildingKind } from '../world/types'
import { TILE_SIZE } from '../world/types'

/**
 * Procedural building renderer — one consistent architectural style:
 * stone foundation, plaster walls with timber frame, shoji windows,
 * noren-curtained door, kawara-tile gable roof with deep eaves.
 * Light comes from the top-left (matches all sprites).
 *
 * Buildings are baked into the static world canvas at load time.
 */

interface BuildingStyle {
  roof: [string, string, string] // [base, highlight, shadow]
  noren: string
  icon: IconKind
  /** Extra horizontal beam suggesting a second storey. */
  secondStorey?: boolean
  /** Workshop-style wide door instead of a noren doorway. */
  wideDoor?: boolean
  /** Long station canopy. */
  canopy?: boolean
}

type IconKind = 'house' | 'book' | 'monitor' | 'gear' | 'train' | 'mail'

const STYLES: Record<BuildingKind, BuildingStyle> = {
  home: { roof: [PAL.roofWarm, PAL.roofWarmLight, PAL.roofWarmDark], noren: PAL.indigo, icon: 'house' },
  library: { roof: [PAL.roof, PAL.roofLight, PAL.roofDark], noren: '#7a5a3c', icon: 'book', secondStorey: true },
  'tech-center': {
    roof: [PAL.roof, PAL.roofLight, PAL.roofDark],
    noren: PAL.metalDark,
    icon: 'monitor',
    secondStorey: true,
  },
  workshop: {
    roof: ['#8a6a4f', '#a37b52', '#6e5136'],
    noren: '#4a4450',
    icon: 'gear',
    wideDoor: true,
  },
  station: {
    roof: [PAL.roof, PAL.roofLight, PAL.roofDark],
    noren: PAL.redDark,
    icon: 'train',
    canopy: true,
  },
  'post-office': { roof: [PAL.red, '#d98a8a', PAL.redDark], noren: PAL.red, icon: 'mail' },
  'cottage-a': { roof: [PAL.roofWarm, PAL.roofWarmLight, PAL.roofWarmDark], noren: '#7a5a3c', icon: 'house' },
  'cottage-b': { roof: [PAL.roof, PAL.roofLight, PAL.roofDark], noren: '#549150', icon: 'house' },
}

function fill(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** Shoji window: timber frame, cream panes, wooden lattice. */
function shoji(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  fill(ctx, PAL.outline, x - 1, y - 1, w + 2, h + 2)
  fill(ctx, PAL.woodDark, x, y, w, h)
  fill(ctx, PAL.cream, x + 1, y + 1, w - 2, h - 2)
  fill(ctx, PAL.wood, x + Math.floor(w / 2), y + 1, 1, h - 2) // vertical lattice
  fill(ctx, PAL.wood, x + 1, y + Math.floor(h / 2), w - 2, 1) // horizontal lattice
  fill(ctx, PAL.plasterShade, x + 1, y + h - 2, w - 2, 1) // sill shade
}

/** Noren doorway: dark opening with a split curtain. */
function doorway(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, noren: string): void {
  fill(ctx, PAL.outline, x - 1, y - 1, w + 2, h + 2)
  fill(ctx, PAL.woodDeep, x, y, w, h)
  fill(ctx, noren, x, y, w, Math.floor(h * 0.55)) // curtain
  fill(ctx, PAL.outline, x + Math.floor(w / 2), y, 1, Math.floor(h * 0.55)) // centre split
  fill(ctx, '#00000033', x, y + Math.floor(h * 0.55) - 2, w, 2)
  fill(ctx, PAL.stoneDark, x - 2, y + h, w + 4, 2) // step
}

/** Small plaque icon above the door. */
function plaque(ctx: CanvasRenderingContext2D, kind: IconKind, cx: number, y: number): void {
  const w = 18
  const h = 12
  const x = cx - Math.floor(w / 2)
  fill(ctx, PAL.outline, x, y, w, h)
  fill(ctx, PAL.wood, x + 1, y + 1, w - 2, h - 2)
  const ink = PAL.outline
  switch (kind) {
    case 'house':
      fill(ctx, ink, x + 5, y + 4, 8, 1)
      fill(ctx, ink, x + 6, y + 3, 6, 1)
      fill(ctx, ink, x + 6, y + 5, 1, 4)
      fill(ctx, ink, x + 11, y + 5, 1, 4)
      fill(ctx, ink, x + 6, y + 8, 6, 1)
      break
    case 'book':
      fill(ctx, ink, x + 4, y + 3, 4, 6)
      fill(ctx, ink, x + 10, y + 3, 4, 6)
      fill(ctx, PAL.cream, x + 5, y + 4, 2, 4)
      fill(ctx, PAL.cream, x + 11, y + 4, 2, 4)
      break
    case 'monitor':
      fill(ctx, ink, x + 4, y + 3, 10, 6)
      fill(ctx, '#9fd4e8', x + 5, y + 4, 8, 4)
      fill(ctx, ink, x + 8, y + 9, 2, 1)
      break
    case 'gear':
      fill(ctx, ink, x + 6, y + 3, 6, 6)
      fill(ctx, PAL.cream, x + 8, y + 5, 2, 2)
      fill(ctx, ink, x + 5, y + 2, 2, 2)
      fill(ctx, ink, x + 11, y + 2, 2, 2)
      fill(ctx, ink, x + 5, y + 8, 2, 2)
      fill(ctx, ink, x + 11, y + 8, 2, 2)
      break
    case 'train':
      fill(ctx, ink, x + 4, y + 3, 10, 6)
      fill(ctx, '#9fd4e8', x + 5, y + 4, 8, 2)
      fill(ctx, ink, x + 6, y + 8, 2, 2)
      fill(ctx, ink, x + 10, y + 8, 2, 2)
      break
    case 'mail':
      fill(ctx, ink, x + 4, y + 3, 10, 7)
      fill(ctx, PAL.cream, x + 5, y + 4, 8, 5)
      fill(ctx, ink, x + 5, y + 4, 4, 1)
      fill(ctx, ink, x + 9, y + 4, 4, 1)
      fill(ctx, ink, x + 6, y + 5, 2, 1)
      fill(ctx, ink, x + 8, y + 5, 2, 1)
      fill(ctx, ink, x + 7, y + 6, 4, 1)
      break
  }
}

export function drawBuilding(ctx: CanvasRenderingContext2D, building: Building): void {
  const style = STYLES[building.kind]
  const x = building.tx * TILE_SIZE
  const y = building.ty * TILE_SIZE
  const w = building.tw * TILE_SIZE
  const h = building.th * TILE_SIZE

  const roofH = Math.min(34, Math.max(16, Math.round(h * 0.36)))
  const wallTop = y + roofH - 6
  const wallBottom = y + h

  /* ---- Wall ---- */
  fill(ctx, PAL.plaster, x, wallTop, w, wallBottom - wallTop)
  fill(ctx, PAL.plasterShade, x + w - 3, wallTop, 3, wallBottom - wallTop) // right shade
  fill(ctx, PAL.plasterShade, x, wallBottom - 3, w, 3) // ground shade

  // Timber frame: corner posts + intermediate posts
  const postColor = PAL.woodDark
  fill(ctx, postColor, x, wallTop, 3, wallBottom - wallTop)
  fill(ctx, postColor, x + w - 3, wallTop, 3, wallBottom - wallTop)
  const postSpacing = 40
  for (let px = x + postSpacing; px < x + w - 6; px += postSpacing) {
    fill(ctx, postColor, px, wallTop, 2, wallBottom - wallTop)
  }
  // Beams
  fill(ctx, postColor, x, wallTop, w, 3)
  fill(ctx, PAL.wood, x, wallTop, w, 1)
  if (style.secondStorey && h > 70) {
    const beamY = wallTop + Math.floor((wallBottom - wallTop) * 0.45)
    fill(ctx, postColor, x, beamY, w, 3)
    fill(ctx, PAL.wood, x, beamY, w, 1)
  }

  /* ---- Foundation ---- */
  fill(ctx, PAL.stone, x, wallBottom - 6, w, 6)
  fill(ctx, PAL.stoneDark, x, wallBottom - 6, w, 2)
  fill(ctx, PAL.stoneDeep, x, wallBottom - 2, w, 2)
  for (let sx = x + 6; sx < x + w - 4; sx += 12) {
    fill(ctx, PAL.stoneDeep, sx, wallBottom - 4, 1, 2)
  }

  /* ---- Door + windows ---- */
  const floorY = wallBottom - 6
  const doorW = style.wideDoor ? 26 : 18
  const doorH = style.wideDoor ? 30 : 26
  const doorX = Math.floor(x + (w - doorW) / 2)
  const doorY = floorY - doorH

  if (style.wideDoor) {
    // Workshop: double cargo doors
    fill(ctx, PAL.outline, doorX - 1, doorY - 1, doorW + 2, doorH + 2)
    fill(ctx, PAL.wood, doorX, doorY, doorW, doorH)
    for (let ly = doorY + 2; ly < doorY + doorH - 2; ly += 4) {
      fill(ctx, PAL.woodDark, doorX + 1, ly, doorW - 2, 1)
    }
    fill(ctx, PAL.outline, doorX + Math.floor(doorW / 2), doorY, 1, doorH)
    fill(ctx, PAL.stoneDark, doorX - 2, floorY, doorW + 4, 2)
  } else {
    doorway(ctx, doorX, doorY, doorW, doorH, style.noren)
  }
  plaque(ctx, style.icon, doorX + Math.floor(doorW / 2), doorY - 15)

  // Windows flanking the door
  const winW = 18
  const winH = 16
  const gap = 14
  const winY = floorY - doorH + 2
  const leftWinX = doorX - gap - winW
  const rightWinX = doorX + doorW + gap
  if (leftWinX > x + 6) shoji(ctx, leftWinX, winY, winW, winH)
  if (rightWinX + winW < x + w - 6) shoji(ctx, rightWinX, winY, winW, winH)

  // Upper windows for two-storey styles
  if (style.secondStorey && h > 70) {
    const upperY = wallTop + 8
    if (upperY + winH < doorY - 16) {
      const midX = Math.floor(x + w / 2)
      shoji(ctx, midX - gap - winW, upperY, winW, winH - 2)
      shoji(ctx, midX + gap, upperY, winW, winH - 2)
    }
  }

  /* ---- Roof: kawara tiles with deep eaves ---- */
  const [roofBase, roofLight, roofDark] = style.roof
  const eaveOverhang = style.canopy ? 16 : 10
  const topOverhang = 4

  for (let row = 0; row < roofH; row++) {
    const progress = row / (roofH - 1)
    const overhang = Math.round(topOverhang + progress * (eaveOverhang - topOverhang))
    const rx = x - overhang
    const rw = w + overhang * 2
    const ry = y + row

    if (row === 0) {
      fill(ctx, roofDark, rx, ry, rw, 2)
      fill(ctx, roofLight, rx, ry, rw, 1)
      continue
    }
    if (row === roofH - 1) {
      fill(ctx, PAL.outline, rx, ry, rw, 1) // eave edge
      continue
    }
    if (row === roofH - 2) {
      fill(ctx, roofDark, rx, ry, rw, 1)
      continue
    }
    // Tile bands
    const band = row % 4
    fill(ctx, band === 0 ? roofDark : band === 1 ? roofLight : roofBase, rx, ry, rw, 1)
    if (band === 0) {
      // Tile column seams
      for (let sx = rx + 6; sx < rx + rw - 4; sx += 8) {
        fill(ctx, roofDark, sx, ry, 1, 1)
      }
    }
    // Gable side shading (right side darker)
    fill(ctx, roofDark, rx + rw - 3, ry, 3, 1)
    fill(ctx, roofLight, rx, ry, 2, 1)
  }

  // Chimney for the workshop
  if (building.kind === 'workshop') {
    const cx = x + w - 34
    fill(ctx, PAL.outline, cx, y - 10, 12, 24)
    fill(ctx, PAL.stone, cx + 1, y - 9, 10, 23)
    fill(ctx, PAL.stoneDark, cx + 7, y - 9, 4, 23)
    fill(ctx, PAL.stoneDeep, cx + 1, y - 9, 10, 3)
  }

  // Station platform canopy line
  if (style.canopy) {
    fill(ctx, PAL.woodDeep, x - 4, wallTop + 2, w + 8, 2)
  }
}
