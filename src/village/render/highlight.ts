import { type Camera, type Rect } from '../world/types'
import type { View } from './camera'

/**
 * Selection highlight for portfolio buildings: a warm halo + soft glow
 * drawn over the baked world. Hover is calm; the active selection pulses
 * gently (static when reduced motion is on). Screen-space drawing.
 */

export interface HighlightStyle {
  hover: boolean
  active: boolean
}

export function drawBuildingHighlight(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  camera: Camera,
  zoom: number,
  style: HighlightStyle,
  t: number,
  reduced: boolean,
  view: View,
): void {
  if (!style.hover && !style.active) return

  const x = Math.round((rect.x - camera.x) * zoom)
  const y = Math.round((rect.y - camera.y) * zoom)
  const w = Math.round(rect.w * zoom)
  const h = Math.round(rect.h * zoom)
  if (x + w < 0 || y + h < 0 || x > view.w || y > view.h) return

  const pulse = style.active && !reduced ? 0.5 + 0.5 * Math.sin(t * 3.2) : 1
  const glowAlpha = style.active ? 0.14 + 0.1 * pulse : 0.12
  const edgeAlpha = style.active ? 0.65 + 0.3 * pulse : 0.85
  const edge = style.active ? `rgba(255, 236, 190, ${edgeAlpha})` : `rgba(255, 250, 235, ${edgeAlpha})`

  // Soft interior glow
  ctx.fillStyle = `rgba(255, 226, 170, ${glowAlpha})`
  ctx.fillRect(x, y, w, h)

  // 2px edge (drawn as four strips — no AA)
  ctx.fillStyle = edge
  ctx.fillRect(x, y, w, 2)
  ctx.fillRect(x, y + h - 2, w, 2)
  ctx.fillRect(x, y, 2, h)
  ctx.fillRect(x + w - 2, y, 2, h)

  // Corner ticks — a quiet "this is a destination" cue
  ctx.fillStyle = '#fff8e7'
  const tick = 5
  ctx.fillRect(x - 1, y - 1, tick, 2)
  ctx.fillRect(x - 1, y - 1, 2, tick)
  ctx.fillRect(x + w - tick + 1, y - 1, tick, 2)
  ctx.fillRect(x + w - 1, y - 1, 2, tick)
  ctx.fillRect(x - 1, y + h - 1, tick, 2)
  ctx.fillRect(x - 1, y + h - tick + 1, 2, tick)
  ctx.fillRect(x + w - tick + 1, y + h - 1, tick, 2)
  ctx.fillRect(x + w - 1, y + h - tick + 1, 2, tick)
}
