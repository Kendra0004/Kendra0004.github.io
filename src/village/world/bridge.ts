/**
 * World-space geometry of the village bridge — the single source of
 * truth shared by the 3D railings (Scenery) and the orientation tests.
 *
 * Derived from the tile map (see MAP_ROWS), not from guesswork:
 *  - the river flows EAST–WEST (water rows 36–39 span the full map
 *    width), so the flow direction is +X,
 *  - the village path crosses it NORTH–SOUTH at cols 34–35 (the only
 *    `bridge` tiles, tx33–37 × ty36–39), so the crossing axis is +Z,
 *  - tile → world: world = (tile − 36, tile − 24), which puts the deck
 *    at x −3…2, z 12…16.
 *
 * The guard rails therefore run along the deck's EAST/WEST edges
 * (constant x, spanning the full z depth): perpendicular to the river
 * flow, aligned with the planks, and open at both path entrances.
 */
export const BRIDGE = {
  /** Deck footprint (world units). */
  x0: -3,
  x1: 2,
  z0: 12,
  z1: 16,
  /** Rail lines — the deck's east/west edges (crossing stays open on z). */
  railX: [-3, 2],
  /** Deck top surface (terrain quads sit at y 0.12). */
  deckY: 0.12,
} as const

/** Map tiles of the bridge deck (for data-level tests). */
export const BRIDGE_TILES = { tx0: 33, tx1: 37, ty0: 36, ty1: 39 } as const
