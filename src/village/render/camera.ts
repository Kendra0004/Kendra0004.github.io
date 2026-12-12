import { type Building, type Camera, type World } from '../world/types'

/**
 * Camera: two fixed vantages — the zoomed-out village overview and a
 * building focus — plus scripted eased transitions between them.
 * Snaps to whole pixels (no sub-pixel shimmer with nearest-neighbour
 * scaling). Pure functions — unit-testable without a canvas.
 *
 * Every vantage takes the current logical `view` (width × height of the
 * viewport in logical px) so composition adapts to any aspect ratio.
 */

export interface View {
  w: number
  h: number
}

/** Extra world-px of sky shown above the map top in the overview. */
export const SKY_RESERVE = 130

/**
 * World-px cropped from each side in the overview. Only the border
 * forest lives there — buildings start at x=118 — so wide viewports
 * zoom in enough to keep the composition tight instead of floating
 * the world in empty space.
 */
export const SIDE_CROP = 160

export function clampCamera(x: number, y: number, zoom: number, world: World, view: View): Camera {
  const viewW = view.w / zoom
  const viewH = view.h / zoom
  // When the view is larger than the world, min/max flip so the world
  // can be centred (negative offsets) instead of pinned to an edge.
  const minX = Math.min(0, world.widthPx - viewW)
  const maxX = Math.max(0, world.widthPx - viewW)
  const minY = Math.min(0, world.heightPx - viewH)
  const maxY = Math.max(0, world.heightPx - viewH)
  return {
    x: Math.round(Math.min(maxX, Math.max(minX, x))),
    y: Math.round(Math.min(maxY, Math.max(minY, y))),
    zoom,
  }
}

/** Zoom that fits the world (plus sky, minus side forest) in the view. */
export function overviewZoom(world: World, view: View): number {
  return Math.min(
    1,
    view.w / (world.widthPx - SIDE_CROP),
    view.h / (world.heightPx + SKY_RESERVE),
  )
}

/** Vantage A — the whole village landscape, filling the viewport. */
export function overviewCamera(world: World, view: View): Camera {
  const zoom = overviewZoom(world, view)
  return clampCamera(
    (world.widthPx - view.w / zoom) / 2,
    (world.heightPx - view.h / zoom) / 2,
    zoom,
    world,
    view,
  )
}

/** Vantage B — centre a building at reading zoom. */
export function buildingCamera(building: Building, world: World, view: View): Camera {
  const cx = (building.tx + building.tw / 2) * 16
  const cy = (building.ty + building.th / 2) * 16
  return clampCamera(cx - view.w / 2, cy - view.h / 2, 1, world, view)
}

/** Cubic ease-in-out, clamped to [0, 1]. */
export function easeInOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return clamped < 0.5 ? 4 * clamped ** 3 : 1 - (-2 * clamped + 2) ** 3 / 2
}

/**
 * One scripted step from `from` toward `to` at progress `t` (0…1),
 * eased and snapped to whole pixels. Both endpoints are valid clamped
 * cameras, so the interpolated path stays inside the world.
 */
export function easeCamera(from: Camera, to: Camera, t: number): Camera {
  const e = easeInOutCubic(t)
  return {
    x: Math.round(from.x + (to.x - from.x) * e),
    y: Math.round(from.y + (to.y - from.y) * e),
    zoom: from.zoom + (to.zoom - from.zoom) * e,
  }
}
