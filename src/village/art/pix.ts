import type { TileArt } from './tiles'

/**
 * Tiny pixel-art buffer: build sprites with rect/line primitives instead
 * of hand-counted string rows. Cells hold palette chars; undefined = clear.
 */
export class Pix {
  readonly width: number
  readonly height: number
  private grid: (string | undefined)[][]

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.grid = Array.from({ length: height }, () => Array(width).fill(undefined))
  }

  set(x: number, y: number, ch: string): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    this.grid[y][x] = ch
  }

  rect(x: number, y: number, w: number, h: number, ch: string): void {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) this.set(x + dx, y + dy, ch)
  }

  /** Filled rect with outline char around it. */
  box(x: number, y: number, w: number, h: number, fill: string, outline: string): void {
    this.rect(x, y, w, h, fill)
    for (let dx = 0; dx < w; dx++) {
      this.set(x + dx, y, outline)
      this.set(x + dx, y + h - 1, outline)
    }
    for (let dy = 0; dy < h; dy++) {
      this.set(x, y + dy, outline)
      this.set(x + w - 1, y + dy, outline)
    }
  }

  hline(x1: number, x2: number, y: number, ch: string): void {
    for (let x = x1; x <= x2; x++) this.set(x, y, ch)
  }

  vline(x: number, y1: number, y2: number, ch: string): void {
    for (let y = y1; y <= y2; y++) this.set(x, y, ch)
  }

  /** Copy another sprite into the buffer at (dx, dy). */
  blit(art: TileArt, dx: number, dy: number): void {
    art.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x]
        if (ch && ch !== ' ') this.set(dx + x, dy + y, ch)
      }
    })
  }

  toArt(palette: Record<string, string>): TileArt {
    return {
      palette,
      rows: this.grid.map((row) => row.map((ch) => ch ?? ' ').join('')),
    }
  }
}
