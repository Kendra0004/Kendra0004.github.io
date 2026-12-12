import { Box, BuildingBase, Roof } from './BuildingDetails'
import { MAT } from './materials'
import { GLBBuilding } from './GLBBuilding'
import { HALL_POS, HALL_SIZE } from './hallSpec'
import villageHallUrl from '../assets/village_hall.glb?url'

/**
 * Village Hall — Civic (Phase 3.4B, refined in Phase 4).
 *
 * The village hall is modelled in Blender and shipped as
 * `village_hall.glb`. This file keeps a procedural fallback (the
 * same enlarged civic massing: 12 × 4.2 footprint, 3.9 walls, wide
 * four-post entrance porch over tall double doors, stone stair to
 * the path, noticeboard and front garden) so the village is never
 * left with an empty plot if the GLB fails to load.
 */

const W = HALL_SIZE.w
const D = HALL_SIZE.d
const WALL_H = HALL_SIZE.wallH
const BASE = HALL_SIZE.base
const FRONT = D / 2
const POS = HALL_POS

/** Procedural fallback for the Village Hall. */
export function VillageHallProcedural() {
  return (
    <group position={POS}>
      <BuildingBase w={W} d={D} />

      {/* Walls with a timber frame */}
      <mesh position={[0, BASE + WALL_H / 2, 0]} material={MAT.plasterWarm} castShadow receiveShadow>
        <boxGeometry args={[W, WALL_H, D]} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <Box
            key={`c${sx}${sz}`}
            args={[0.24, WALL_H, 0.24]}
            position={[(sx * W) / 2, BASE + WALL_H / 2, (sz * D) / 2]}
            material={MAT.timber}
          />
        )),
      )}

      {/* Gabled roof, muted palette */}
      <Roof w={W} d={D} baseY={BASE + WALL_H} overhang={0.85} roofMat={MAT.roof} detail snowName="VillageHall" />

      {/* Wide covered entrance: stone deck, four posts, canopy */}
      <Box args={[6.4, 0.18, 1.1]} position={[0, BASE - 0.09, FRONT + 0.5]} material={MAT.stone} />
      <Box args={[6.7, 0.12, 1.2]} position={[0, BASE - 0.2, FRONT + 0.5]} material={MAT.stoneDark} />
      {[-1, 1].map((sx) =>
        [0.1, 1.0].map((dz) => (
          <Box
            key={`p${sx}${dz}`}
            args={[0.2, 3.5, 0.2]}
            position={[sx * 2.95, BASE + 1.75, FRONT + dz]}
            material={MAT.timber}
          />
        )),
      )}
      <Box args={[6.6, 0.26, 0.24]} position={[0, BASE + 3.45, FRONT + 1.05]} material={MAT.timberDark} />
      <Box args={[6.8, 0.16, 2.1]} position={[0, BASE + 3.52, FRONT + 0.55]} material={MAT.concrete} />

      {/* Stone stair down to the village path */}
      <Box args={[3.0, 0.4, 0.34]} position={[0, 0.2, FRONT + 1.07]} material={MAT.stone} />
      <Box args={[3.1, 0.2, 0.34]} position={[0, 0.1, FRONT + 1.41]} material={MAT.stoneDark} />

      {/* Tall double doors in the middle of the facade */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.78, BASE + 1.4, FRONT - 0.02]}>
          <Box args={[1.4, 2.7, 0.14]} position={[0, 0, 0]} material={MAT.timberDark} />
          <mesh position={[0, -0.05, 0.07]} material={MAT.door}>
            <planeGeometry args={[1.2, 2.5]} />
          </mesh>
          <Box args={[0.07, 0.3, 0.07]} position={[0.55, -0.1, 0.1]} material={MAT.metal} castShadow={false} />
        </group>
      ))}

      {/* Shoji window west of the porch */}
      <Box args={[1.9, 1.9, 0.06]} position={[-4.6, BASE + 2.3, FRONT + 0.01]} material={MAT.timberDark} />
      <mesh position={[-4.6, BASE + 2.3, FRONT + 0.05]} material={MAT.plaster}>
        <planeGeometry args={[1.7, 1.7]} />
      </mesh>

      {/* Noticeboard east of the porch */}
      <Box args={[0.1, 1.5, 0.1]} position={[3.75, 0.75, FRONT + 0.05]} material={MAT.timberDark} />
      <Box args={[0.1, 1.5, 0.1]} position={[5.55, 0.75, FRONT + 0.05]} material={MAT.timberDark} />
      <Box args={[1.9, 0.8, 0.12]} position={[4.65, BASE + 2.15, FRONT + 0.02]} material={MAT.woodLight} />
      <Box args={[1.2, 0.14, 0.03]} position={[4.4, BASE + 2.32, FRONT + 0.09]} material={MAT.timberDark} castShadow={false} />

      {/* Front garden: two fenced beds flanking the porch, along the path */}
      {[-1, 1].map((sx) => (
        <group key={`g${sx}`}>
          <Box args={[2.2, 0.06, 0.9]} position={[sx * 4.5, 0.05, 2.68]} material={MAT.hedge} castShadow={false} />
          <Box args={[2.0, 0.5, 0.36]} position={[sx * 4.5, 0.25, 3.0]} material={MAT.hedge} />
          {[-0.6, 0, 0.6].map((dx, i) => (
            <Box
              key={i}
              args={[0.3, 0.3, 0.3]}
              position={[sx * 4.5 + dx, 0.2, 2.5]}
              material={i % 2 ? MAT.flowerPink : MAT.flowerYellow}
              castShadow={false}
            />
          ))}
        </group>
      ))}
    </group>
  )
}

export function VillageHall() {
  return (
    <GLBBuilding
      url={villageHallUrl}
      position={POS}
      fallback={VillageHallProcedural}
    />
  )
}
