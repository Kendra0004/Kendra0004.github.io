/**
 * Village navigation state machine — drives the camera-based portfolio
 * navigation (Hoshimura is an illustrated portfolio, not a game).
 *
 *   overview ──select──▶ transitioning ──arrive──▶ contentOpen
 *       ▲                    │   ▲                    │
 *       └────returnEnd──── returning ◀──close─────────┘
 *
 * Pure functions: selection is ignored unless the machine is idle, so
 * repeated clicks can never start conflicting camera animations.
 */

import { TILE_SIZE, type Building, type Rect, type World } from './world/types'

export type VillagePhase =
  | 'overview'
  | 'transitioning'
  | 'contentOpen'
  | 'returning'

/** Interactive hotspot rect for a building (footprint + roof eaves). */
export function buildingHotspot(building: Building): Rect {
  const eaves = building.kind === 'station' ? 16 : 10
  return {
    x: building.tx * TILE_SIZE - eaves,
    y: building.ty * TILE_SIZE,
    w: building.tw * TILE_SIZE + eaves * 2,
    h: building.th * TILE_SIZE,
  }
}

/** Hotspot for a location id ('home', 'library', …), if it has a building. */
export function hotspotForLocation(id: string, world: World): Rect | undefined {
  const building = world.buildings.find((b) => b.kind === id)
  return building ? buildingHotspot(building) : undefined
}

export interface Navigation {
  phase: VillagePhase
  /** Location id currently selected / focused (null in overview). */
  selected: string | null
}

export function createNavigation(initial: string | null = null): Navigation {
  if (initial) return { phase: 'contentOpen', selected: initial }
  return { phase: 'overview', selected: null }
}

/** Request a building selection. Ignored unless idle (no conflicts). */
export function selectLocation(nav: Navigation, id: string): Navigation {
  if (nav.phase !== 'overview') return nav
  return { phase: 'transitioning', selected: id }
}

/** Camera reached the building — content may open now. */
export function arrive(nav: Navigation): Navigation {
  if (nav.phase !== 'transitioning') return nav
  return { phase: 'contentOpen', selected: nav.selected }
}

/** Content closed — camera returns to the village overview. */
export function closeContent(nav: Navigation): Navigation {
  if (nav.phase !== 'contentOpen') return nav
  return { phase: 'returning', selected: nav.selected }
}

/** Return flight finished. */
export function returnEnd(nav: Navigation): Navigation {
  if (nav.phase !== 'returning') return nav
  return { phase: 'overview', selected: null }
}

/** Cancel a flight back to the overview (e.g. browser back pressed). */
export function cancel(nav: Navigation): Navigation {
  if (nav.phase === 'overview') return nav
  return { phase: 'returning', selected: nav.selected }
}
