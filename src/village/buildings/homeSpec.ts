/**
 * My Home placement facts (Phase 4) — WORLD coordinates.
 *
 * Pure data shared by MyHome.tsx and the placement tests:
 *  - CHERRY_POSITION: the cherry tree stands SE of the house, with a
 *    measured ≥1 unit canopy gap from the house roof and the
 *    neighbouring cottage from every angle (Phase 4 fix — it used to
 *    intersect the west gable),
 *  - MY_HOME_GLB_RECT: the rendered footprint of `my_home.glb`
 *    (local bbox −4.91…4.78 × −3.07…4.36, placed at (−19, 0, 0.6);
 *    measured with assets/blender/buildings/verify_glb.mjs).
 */

/** Cherry tree trunk position (world). */
export const CHERRY_POSITION: readonly [number, number, number] = [-10, 0, -5]

/** Worst-case canopy reach of CherryBlossomTree: blob centre ≤1.9 from
 *  the trunk + sphere radius 1.05 × max scale 1.8 ≈ 3.8 units. */
export const CHERRY_CANOPY_REACH = 3.8

/** Rendered my_home.glb footprint (world). */
export const MY_HOME_GLB_RECT = {
  minX: -23.91,
  maxX: -14.22,
  minZ: -2.47,
  maxZ: 4.96,
} as const
