/**
 * Isometric camera math for the 3D village prototype.
 *
 * Pure functions — unit-testable without a renderer. The camera is a
 * fixed-angle orthographic rig: a vantage is a target point + a zoom,
 * and the eye position is always derived from the target through one
 * constant isometric direction (cinematic, never a free game camera).
 *
 * The navigation state machine (overview → transitioning → contentOpen
 * → returning → overview) is unchanged: these functions only describe
 * where the camera sits for a given key and how two vantages blend.
 */

import { easeInOutCubic } from '../render/camera'
import { BUILDINGS } from '../world/mapData'
import { DRAG_PITCH_LIMIT_DEG } from './orbitControl'

/** 1 scene unit = 1 map tile (16 world px). Map origin (0,0) top-left. */
export const TILE = 16
export const MAP_TILES_W = 72
export const MAP_TILES_H = 48

/** World px → scene units (village centred on the origin, south = +Z). */
export function pxToWorld(px: number, py: number): { x: number; z: number } {
  return { x: px / TILE - MAP_TILES_W / 2, z: py / TILE - MAP_TILES_H / 2 }
}

/** Tile → scene units. */
export function tileToWorld(tx: number, ty: number): { x: number; z: number } {
  return { x: tx - MAP_TILES_W / 2, z: ty - MAP_TILES_H / 2 }
}

export interface IsoView {
  /** Degrees around Y from +Z (south). */
  azimuthDeg: number
  /** Degrees above the horizon. */
  elevationDeg: number
  /** Eye distance from the target (only matters for near/far planes). */
  dist: number
  /**
   * Mouse-orbit offset around the target (Phase 3.4): added to the
   * isometric base angles, so the eye swings around the village
   * instead of sliding sideways.
   */
  orbit?: { yaw: number; pitch: number }
}

/** The one fixed isometric angle used by every vantage. */
export const ISO: IsoView = { azimuthDeg: 45, elevationDeg: 30, dist: 140 }

/**
 * The four extreme orbit views for framing: the camera can make a full
 * idle revolution and drag the pitch to ±DRAG_PITCH_LIMIT_DEG, so the
 * overview is fitted at every 45° of yaw at both pitch extremes.
 * Framing at THESE guarantees the whole village stays inside the frame
 * wherever the automatic orbit or a manual drag leaves the camera.
 */
const ORBIT_YAW_SAMPLES = [0, 45, 90, 135, 180, 225, 270, 315]
const ORBIT_EXTREMES: IsoView[] = ORBIT_YAW_SAMPLES.flatMap((yaw) =>
  [-DRAG_PITCH_LIMIT_DEG, DRAG_PITCH_LIMIT_DEG].map((pitch) => ({
    ...ISO,
    orbit: { yaw, pitch },
  })),
)

/** Eye offset from the target — isometric base angle + orbit offset. */
export function isoOffset(view: IsoView = ISO): { x: number; y: number; z: number } {
  const az = ((view.azimuthDeg + (view.orbit?.yaw ?? 0)) * Math.PI) / 180
  const el = ((view.elevationDeg + (view.orbit?.pitch ?? 0)) * Math.PI) / 180
  return {
    x: Math.cos(el) * Math.sin(az) * view.dist,
    y: Math.sin(el) * view.dist,
    z: Math.cos(el) * Math.cos(az) * view.dist,
  }
}

export interface Bounds3 {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  /** Height of the tallest content inside the bounds. */
  height: number
}

export interface Viewport {
  w: number
  h: number
}

/**
 * Orthographic zoom (device-independent px per scene unit) that fits the
 * projected bounds into the viewport. The projection accounts for the
 * isometric angle: diagonal (x+z) extents share the screen horizontally,
 * and depth contributes to screen height through the elevation.
 *
 * `view` defaults to the neutral ISO angle; pass an orbited view to
 * frame the bounds AS THEY APPEAR AT THAT ORBIT POSITION.
 */
export function fitOrthoZoom(
  bounds: Bounds3,
  viewport: Viewport,
  margin = 0.94,
  view: IsoView = ISO,
): number {
  const w = Math.max(0.1, bounds.maxX - bounds.minX)
  const d = Math.max(0.1, bounds.maxZ - bounds.minZ)
  const h = Math.max(0.1, bounds.height)
  const az = ((view.azimuthDeg + (view.orbit?.yaw ?? 0)) * Math.PI) / 180
  const el = ((view.elevationDeg + (view.orbit?.pitch ?? 0)) * Math.PI) / 180
  // Axis-aligned box projected onto the screen plane.
  const screenX = w * Math.abs(Math.cos(az)) + d * Math.abs(Math.sin(az))
  const screenY =
    (w * Math.abs(Math.sin(az)) + d * Math.abs(Math.cos(az))) * Math.sin(el) +
    h * Math.cos(el)
  const zoom = Math.min(viewport.w / screenX, viewport.h / screenY)
  return Math.max(0.5, zoom * margin)
}

/**
 * Zoom that fits the bounds at EVERY extreme orbit position: the widest
 * projected box wins, so nothing clips through a full automatic
 * revolution or a manual drag to the pitch limits.
 */
export function fitOrbitSafeZoom(bounds: Bounds3, viewport: Viewport, margin = 0.94): number {
  let zoom = Infinity
  for (const view of ORBIT_EXTREMES) {
    zoom = Math.min(zoom, fitOrthoZoom(bounds, viewport, margin, view))
  }
  return zoom
}

export interface Vantage {
  target: { x: number; y: number; z: number }
  zoom: number
}

/** All portfolio buildings + margin — the overview must keep every one visible. */
export const VILLAGE_BOUNDS: Bounds3 = {
  minX: -30,
  maxX: 29,
  minZ: -21,
  maxZ: 13,
  height: 8,
}

/** My Home plot: house + garden + cherry tree (the prototype focus). */
export const HOME_BOUNDS: Bounds3 = {
  minX: -25.5,
  maxX: -12.5,
  minZ: -1.5,
  maxZ: 7.5,
  height: 7,
}

export const HOME_CENTER = { x: -19, y: 1.6, z: 3 }

/**
 * Overview composition differs by orientation — portrait is recomposed,
 * not shrunk: the same world, but the frame is re-balanced so the
 * village sits centred with a pink-sky band above and foreground
 * meadow below (filled by scenery, not left bare).
 */
const OVERVIEW_DESKTOP_TARGET = { x: -0.5, y: 6.2, z: -2 }
const OVERVIEW_PORTRAIT_TARGET = { x: -0.5, y: 5.5, z: -2 }

/** Per-building close-up framing (x/z half-extents + focus height). */
const DETAIL_FRAMING: Record<string, { mx: number; mz: number; h: number; dz?: number }> = {
  library: { mx: 6.5, mz: 6.5, h: 7 }, // building + reading garden
  'tech-center': { mx: 7, mz: 7, h: 6 }, // wide facade + planters
  workshop: { mx: 8, mz: 7, h: 7 }, // main body + east work bay
  // Shift south so the frame sits on platform + tracks, not empty field
  // north of the depot.
  station: { mx: 14, mz: 8, h: 7, dz: 1.5 },
  // Tighter: the post box and garden, without the workshop crowding in.
  'post-office': { mx: 5.5, mz: 5.5, h: 6, dz: 0.5 },
}

export function overviewVantage(viewport: Viewport): Vantage {
  const portrait = viewport.h > viewport.w
  return {
    // y is raised above the ground plane so the frame keeps a band of
    // sky above the horizon line (mountains + pink sky stay visible on
    // wide desktop viewports without clipping the far buildings).
    target: portrait ? OVERVIEW_PORTRAIT_TARGET : OVERVIEW_DESKTOP_TARGET,
    // Orbit-safe: fitted at the extreme yaw/pitch positions too, so the
    // whole village stays framed when the pointer sits on either edge.
    zoom: fitOrbitSafeZoom(VILLAGE_BOUNDS, viewport),
  }
}

export function homeVantage(viewport: Viewport): Vantage {
  return {
    target: HOME_CENTER,
    zoom: fitOrthoZoom(HOME_BOUNDS, viewport, 0.9),
  }
}

/** Vantage for a navigation key: 'overview' or a location id. */
export function vantageFor(key: string, viewport: Viewport): Vantage {
  if (key === 'overview') return overviewVantage(viewport)
  if (key === 'home') return homeVantage(viewport)
  // Detailed buildings (Phase 3.4): frame each one around the content
  // it actually shows — garden, work bay, platform and tracks, post box.
  const building = BUILDINGS.find((b) => b.kind === key)
  if (building) {
    const cx = building.tx + building.tw / 2 - MAP_TILES_W / 2
    const f = DETAIL_FRAMING[key] ?? { mx: 9, mz: 7, h: 7 }
    const cz = building.ty + building.th / 2 - MAP_TILES_H / 2 + (f.dz ?? 0)
    const bounds: Bounds3 = {
      minX: cx - f.mx,
      maxX: cx + f.mx,
      minZ: cz - f.mz,
      maxZ: cz + f.mz,
      height: f.h,
    }
    return {
      target: { x: cx, y: 1.6, z: cz },
      zoom: fitOrthoZoom(bounds, viewport, 0.9),
    }
  }
  return overviewVantage(viewport)
}

/** Blend two vantages at eased progress t ∈ [0,1]. */
export function lerpVantage(from: Vantage, to: Vantage, t: number): Vantage {
  const e = easeInOutCubic(t)
  return {
    target: {
      x: from.target.x + (to.target.x - from.target.x) * e,
      y: from.target.y + (to.target.y - from.target.y) * e,
      z: from.target.z + (to.target.z - from.target.z) * e,
    },
    zoom: from.zoom + (to.zoom - from.zoom) * e,
  }
}

/** Transition duration; reduced motion snaps instantly at the call site. */
export const FLIGHT_MS = 1100
