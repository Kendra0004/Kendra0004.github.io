import { BUILDINGS } from '../world/mapData'
import { MAP_TILES_H, MAP_TILES_W } from '../interaction/cameraTransitions'
import { Box, BuildingBase, Roof } from './BuildingDetails'
import { MAT } from './materials'
import { GLBBuilding } from './GLBBuilding'
import post_officeUrl from '../assets/post_office.glb?url'

/**
 * Post Office — Phase 3.4.
 *
 * Identity: the compact one — white plaster under a muted red-brown
 * gable with a POSTAL RED fascia band, an enamel sign board with the
 * circle emblem over the door, a wall lamp, and out by the path a
 * classic RED JAPANESE POST BOX (round-top body, white emblem, slot)
 * plus a small flower garden with hedge and stepping stones.
 *
 * Placement derives from the shared BUILDINGS footprint
 * (tiles 44–50 × 24–27 → world x 8…15, z 0…4); the door faces the
 * dirt path at map row 28 (world z 4) — the tile the hotspot anchor
 * (776, 448) marks (x 12.5, the east side of the facade).
 */

const F = BUILDINGS.find((b) => b.kind === 'post-office')!
const CX = F.tx + F.tw / 2 - MAP_TILES_W / 2 // 11.5 (building centre)
const CZ = F.ty + F.th / 2 - MAP_TILES_H / 2 // 2

const W = 5
const D = 3.4
const WALL_H = 2.9
const BASE = 0.5
const FRONT = D / 2
const DOOR_X = 1 // door axis: world 12.5 = the hotspot anchor

export function PostOfficeProcedural() {
  const cz = CZ - 0.3 // front wall ≈ z 3.4, step onto path row 28

  return (
    <group position={[CX, 0, cz]}>
      <BuildingBase w={W} d={D} />

      {/* White plaster walls */}
      <mesh position={[0, BASE + WALL_H / 2, 0]} material={MAT.plaster} castShadow receiveShadow>
        <boxGeometry args={[W, WALL_H, D]} />
      </mesh>
      {/* Postal red fascia band under the eaves */}
      <Box args={[W + 0.1, 0.3, D + 0.1]} position={[0, BASE + WALL_H - 0.15, 0]} material={MAT.postRed} />
      {/* Corner posts */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <Box
            key={`c${sx}${sz}`}
            args={[0.18, WALL_H, 0.18]}
            position={[(sx * W) / 2, BASE + WALL_H / 2, (sz * D) / 2]}
            material={MAT.timber}
          />
        )),
      )}

      <Roof w={W} d={D} baseY={BASE + WALL_H} overhang={0.6} roofMat={MAT.postRoof} detail snowName="PostOffice" />

      {/* ---- Enamel sign board with the circle emblem ---- */}
      <group position={[DOOR_X, BASE + WALL_H - 0.62, FRONT + 0.07]}>
        <Box args={[2.2, 0.6, 0.1]} position={[0, 0, 0]} material={MAT.postRed} />
        <mesh position={[-0.72, 0, 0.06]} material={MAT.enamel}>
          <circleGeometry args={[0.17, 16]} />
        </mesh>
        <Box args={[1.2, 0.12, 0.03]} position={[0.3, 0.05, 0.065]} material={MAT.enamel} castShadow={false} />
        <Box args={[0.85, 0.1, 0.03]} position={[0.13, -0.11, 0.065]} material={MAT.enamel} castShadow={false} />
      </group>

      {/* ---- Door (axis = hotspot anchor) ---- */}
      <group position={[DOOR_X, BASE + 1.25, FRONT - 0.04]}>
        <Box args={[1.5, 2.3, 0.12]} position={[0, 0, 0]} material={MAT.timberDark} />
        <mesh position={[0, -0.05, 0.07]} material={MAT.door}>
          <planeGeometry args={[1.2, 2.1]} />
        </mesh>
        <Box args={[0.07, 0.3, 0.07]} position={[0.45, -0.1, 0.1]} material={MAT.metal} castShadow={false} />
        {/* Small transom glow above the door */}
        <mesh position={[0, 1.35, 0.07]} material={MAT.lantern}>
          <planeGeometry args={[1.2, 0.3]} />
        </mesh>
      </group>
      <Box args={[1.8, 0.16, 0.6]} position={[DOOR_X, 0.08, FRONT + 0.3]} material={MAT.stone} />

      {/* ---- Windows ---- */}
      {[-1.4, 2.0].map((x) => (
        <group key={x} position={[x, BASE + 1.75, FRONT + 0.03]}>
          <mesh position={[0, 0, 0.01]} receiveShadow>
            <planeGeometry args={[1.1, 1.2]} />
            <meshStandardMaterial color="#37302a" roughness={1} />
          </mesh>
          {/* Parcel silhouettes on the sill inside */}
          <Box args={[0.4, 0.3, 0.1]} position={[-0.2, -0.3, 0.05]} material={MAT.woodLight} castShadow={false} />
          <Box args={[0.3, 0.24, 0.1]} position={[0.25, -0.33, 0.05]} material={MAT.woodPale} castShadow={false} />
          <mesh position={[0, 0, 0.13]} material={MAT.glass}>
            <planeGeometry args={[1.1, 1.2]} />
          </mesh>
          <Box args={[1.3, 0.13, 0.18]} position={[0, 0.66, 0.08]} material={MAT.timberDark} />
          <Box args={[1.3, 0.13, 0.18]} position={[0, -0.66, 0.08]} material={MAT.timberDark} />
          {[-1, 1].map((s) => (
            <Box key={s} args={[0.13, 1.3, 0.18]} position={[s * 0.58, 0, 0.08]} material={MAT.timberDark} />
          ))}
          <Box args={[0.07, 1.2, 0.15]} position={[0, 0, 0.1]} material={MAT.timber} castShadow={false} />
          <Box args={[1.1, 0.07, 0.15]} position={[0, 0, 0.1]} material={MAT.timber} castShadow={false} />
        </group>
      ))}

      {/* ---- Wall lamp beside the door ---- */}
      <group position={[DOOR_X - 1.4, BASE + 2.3, FRONT + 0.05]}>
        <Box args={[0.4, 0.09, 0.09]} position={[0, 0.16, 0.08]} material={MAT.metalDark} />
        <Box args={[0.26, 0.34, 0.26]} position={[0.14, -0.05, 0.16]} material={MAT.lantern} />
        <Box args={[0.34, 0.08, 0.34]} position={[0.14, 0.15, 0.16]} material={MAT.metalDark} />
      </group>

      {/* ---- Hanging postal sign on the west wall ---- */}
      <group position={[-W / 2 - 0.05, BASE + 2.2, 0.4]} rotation={[0, Math.PI / 2, 0]}>
        <Box args={[0.5, 0.09, 0.09]} position={[0, 0.4, 0.2]} material={MAT.metalDark} />
        <Box args={[0.9, 0.7, 0.1]} position={[0, 0, 0.4]} material={MAT.postRed} />
        <mesh position={[0, 0, 0.46]} material={MAT.enamel}>
          <circleGeometry args={[0.16, 16]} />
        </mesh>
      </group>

      {/* ---- Dirt apron: door → village path (map row 28) ---- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[DOOR_X, 0.05, FRONT + 1.0]} receiveShadow material={MAT.path}>
        <planeGeometry args={[1.8, 1.5]} />
      </mesh>

      {/* ---- Red Japanese post box by the path (world 14.6, z 3.6) ---- */}
      <group position={[3.1, 0, 1.9]}>
        {/* Plinth */}
        <Box args={[1.0, 0.24, 0.75]} position={[0, 0.12, 0]} material={MAT.concrete} />
        {/* Body */}
        <Box args={[0.9, 0.95, 0.62]} position={[0, 0.72, 0]} material={MAT.postRed} />
        {/* Round top */}
        <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={MAT.postRed}>
          <cylinderGeometry args={[0.31, 0.31, 0.9, 14]} />
        </mesh>
        {/* Collection slot */}
        <Box args={[0.56, 0.09, 0.06]} position={[0, 1.16, 0.3]} material={MAT.metalDark} castShadow={false} />
        {/* White circle emblem */}
        <mesh position={[0, 0.86, 0.32]} material={MAT.enamel}>
          <circleGeometry args={[0.15, 16]} />
        </mesh>
        <Box args={[0.34, 0.08, 0.03]} position={[0, 0.62, 0.32]} material={MAT.enamel} castShadow={false} />
        {/* Small feet */}
        {[-1, 1].map((s) => (
          <Box key={s} args={[0.16, 0.14, 0.5]} position={[s * 0.3, 0.07, 0]} material={MAT.metalDark} />
        ))}
      </group>

      {/* ---- Garden east of the building: hedge, flowers, stepping
             stones leading from the door to the post box ---- */}
      <Box args={[0.4, 0.45, 2.6]} position={[4.0, 0.22, 0.6]} material={MAT.hedge} />
      <Box args={[1.6, 0.4, 0.4]} position={[3.6, 0.2, -1.2]} material={MAT.hedge} />
      {[
        [3.5, 0.2],
        [3.9, -0.4],
        [4.3, 1.4],
        [3.4, -1.7],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.2, z]} castShadow>
          <sphereGeometry args={[0.14, 6, 5]} />
          <meshStandardMaterial color={i % 2 ? '#f7b6c9' : '#f6e27a'} roughness={1} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh
          key={`s${i}`}
          position={[1.7 + i * 0.55, 0.05, 2.05 - i * 0.06]}
          rotation={[-Math.PI / 2, 0, i * 1.3]}
          material={i % 2 ? MAT.stone : MAT.stoneDark}
          receiveShadow
        >
          <circleGeometry args={[0.34, 7]} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Phase 3.4B: this building is now modelled in Blender and shipped as
 * `post_office.glb`. The GLB is authored in building-local coordinates, so
 * it drops in at the same anchor the procedural prototype used.
 * The procedural version remains as the error-boundary fallback.
 */
export function PostOffice() {
  return (
    <GLBBuilding
      url={post_officeUrl}
      position={[11.5, 0, 1.7]}
      fallback={PostOfficeProcedural}
    />
  )
}
