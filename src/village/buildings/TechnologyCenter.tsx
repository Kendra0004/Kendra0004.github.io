import type { ReactNode } from 'react'
import { BUILDINGS } from '../world/mapData'
import { MAP_TILES_H, MAP_TILES_W } from '../interaction/cameraTransitions'
import { Box, BuildingBase } from './BuildingDetails'
import { MAT } from './materials'
import { GLBBuilding } from './GLBBuilding'
import technology_centerUrl from '../assets/technology_center.glb?url'

/**
 * Technology Center — Phase 3.4.
 *
 * Identity: restrained modernism for the countryside — a timber +
 * glass box with a single mono-pitch (skillion) roof, a clerestory
 * band under the high south edge, three big framed windows that show
 * WORKSTATION SILHOUETTES (desk, monitor glow, chair), a glazed door
 * under a flat cantilever canopy, and concrete/gravel aprons with
 * planter boxes so it sits lightly in the meadow. Deliberately NOT
 * sci-fi: no neon, no antennas, no curved glass.
 *
 * Placement derives from the shared BUILDINGS footprint
 * (tiles 50–61 × 9–15 → world x 14…26, z −15…−8); the door faces the
 * dirt path at map row 16 (world z −8) — the tile the hotspot anchor
 * (896, 256) marks.
 */

const F = BUILDINGS.find((b) => b.kind === 'tech-center')!
const CX = F.tx + F.tw / 2 - MAP_TILES_W / 2 // 20 (door axis)
const CZ = F.ty + F.th / 2 - MAP_TILES_H / 2 // −11.5

const W = 9.5
const D = 5.4
const WALL_H = 3.2
const BASE = 0.5
const FRONT = D / 2

/** Window with muntins over a dark interior backing. */
function FrameWindow({
  w,
  h,
  children,
}: {
  w: number
  h: number
  /** Silhouettes placed between wall and glass. */
  children?: ReactNode
}) {
  return (
    <group>
      <mesh position={[0, 0, 0.01]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#2f3540" roughness={1} />
      </mesh>
      {children}
      <mesh position={[0, 0, 0.16]} material={MAT.glass}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <Box args={[w + 0.2, 0.14, 0.22]} position={[0, h / 2 + 0.05, 0.1]} material={MAT.timberDark} />
      <Box args={[w + 0.2, 0.14, 0.22]} position={[0, -h / 2 - 0.05, 0.1]} material={MAT.timberDark} />
      {[-1, 1].map((s) => (
        <Box key={s} args={[0.14, h + 0.2, 0.22]} position={[(s * w) / 2, 0, 0.1]} material={MAT.timberDark} />
      ))}
      <Box args={[0.1, h, 0.2]} position={[0, 0, 0.12]} material={MAT.metal} castShadow={false} />
      <Box args={[w, 0.1, 0.2]} position={[0, 0, 0.12]} material={MAT.metal} castShadow={false} />
    </group>
  )
}

/** Desk + glowing monitor + chair back — the workstation silhouette. */
function Workstation() {
  return (
    <group>
      {/* Desk top + legs hint */}
      <Box args={[1.5, 0.08, 0.6]} position={[0, -0.35, 0.06]} material={MAT.woodPale} castShadow={false} />
      <Box args={[0.08, 0.5, 0.5]} position={[-0.6, -0.6, 0.06]} material={MAT.metal} castShadow={false} />
      <Box args={[0.08, 0.5, 0.5]} position={[0.6, -0.6, 0.06]} material={MAT.metal} castShadow={false} />
      {/* Monitor (dark frame + lit screen) */}
      <Box args={[0.78, 0.52, 0.05]} position={[0, -0.02, 0.06]} material={MAT.metalDark} castShadow={false} />
      <Box args={[0.68, 0.42, 0.03]} position={[0, -0.02, 0.09]} material={MAT.screen} castShadow={false} />
      <Box args={[0.1, 0.16, 0.06]} position={[0, -0.3, 0.07]} material={MAT.metalDark} castShadow={false} />
      {/* Keyboard */}
      <Box args={[0.5, 0.04, 0.16]} position={[0, -0.29, 0.16]} material={MAT.metalDark} castShadow={false} />
      {/* Chair back */}
      <Box args={[0.5, 0.55, 0.08]} position={[0.15, -0.5, 0.26]} rotation={[0.12, 0, 0]} material={MAT.metalDark} castShadow={false} />
    </group>
  )
}

export function TechnologyCenterProcedural() {
  const cz = CZ + 0.3 // front wall ≈ z −8.5, step onto path row 16
  const roofRise = 0.7
  const roofAngle = Math.atan(roofRise / (D + 0.8))
  const roofY = BASE + WALL_H + roofRise / 2 + 0.1

  return (
    <group position={[CX, 0, cz]}>
      <BuildingBase w={W} d={D} />

      {/* Plaster walls with a timber corner frame */}
      <mesh position={[0, BASE + WALL_H / 2, 0]} material={MAT.plaster} castShadow receiveShadow>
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
      {/* Horizontal timber band where wall meets base and roof */}
      <Box args={[W + 0.1, 0.2, D + 0.1]} position={[0, BASE + 0.1, 0]} material={MAT.timberDark} />
      <Box args={[W + 0.08, 0.2, D + 0.08]} position={[0, BASE + WALL_H - 0.1, 0]} material={MAT.timber} />

      {/* ---- Mono-pitch roof: high at the south (glass) edge ---- */}
      <Box
        args={[W + 0.7, 0.18, D + 0.9]}
        position={[0, roofY, 0]}
        rotation={[-roofAngle, 0, 0]}
        material={MAT.roof}
      />
      {/* Standing-seam ribs */}
      {[-3.4, -1.7, 0, 1.7, 3.4].map((x) => (
        <Box
          key={x}
          args={[0.08, 0.06, D + 0.86]}
          position={[x, roofY + 0.11, 0]}
          rotation={[-roofAngle, 0, 0]}
          material={MAT.roofEdge}
          castShadow={false}
        />
      ))}
      {/* Deep fascia along the high south edge */}
      <Box
        args={[W + 0.7, 0.34, 0.18]}
        position={[0, BASE + WALL_H + roofRise + 0.16, (D + 0.9) / 2 - 0.09]}
        material={MAT.timberDark}
      />

      {/* ---- Clerestory band in the wedge under the roof's high edge ---- */}
      <group position={[0, BASE + WALL_H + 0.42, FRONT + 0.04]}>
        {/* Dark interior backing fills the gap above the wall top */}
        <mesh position={[0, -0.06, -0.03]} receiveShadow>
          <planeGeometry args={[W - 0.4, 0.8]} />
          <meshStandardMaterial color="#2f3540" roughness={1} />
        </mesh>
        <mesh material={MAT.glass}>
          <planeGeometry args={[W - 0.4, 0.5]} />
        </mesh>
        {[-3, -1.5, 0, 1.5, 3].map((x) => (
          <Box key={x} args={[0.09, 0.56, 0.1]} position={[x, 0, 0.04]} material={MAT.metal} castShadow={false} />
        ))}
        <Box args={[W - 0.3, 0.1, 0.12]} position={[0, 0.3, 0.04]} material={MAT.metal} castShadow={false} />
        <Box args={[W - 0.3, 0.1, 0.12]} position={[0, -0.3, 0.04]} material={MAT.metal} castShadow={false} />
      </group>

      {/* ---- Big front windows with workstation silhouettes ---- */}
      <group position={[-3.1, BASE + 1.9, FRONT + 0.03]}>
        <FrameWindow w={2.6} h={1.9}>
          <Workstation />
        </FrameWindow>
      </group>
      <group position={[3.1, BASE + 1.9, FRONT + 0.03]}>
        <FrameWindow w={2.6} h={1.9}>
          <Workstation />
        </FrameWindow>
      </group>
      {/* Narrow side windows */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 + 0.03), BASE + 2.0, 0.6]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <FrameWindow w={1.2} h={1.4} />
        </group>
      ))}

      {/* ---- Glazed entrance door + canopy on posts ---- */}
      <group position={[0, BASE + 1.35, FRONT - 0.04]}>
        <Box args={[1.7, 2.5, 0.12]} position={[0, 0, 0]} material={MAT.metalDark} />
        <mesh position={[0, 0.05, 0.07]} material={MAT.glass}>
          <planeGeometry args={[1.4, 2.2]} />
        </mesh>
        <Box args={[0.08, 0.5, 0.1]} position={[0.5, 0, 0.1]} material={MAT.metal} castShadow={false} />
      </group>
      {/* Shallow awning: stays off the dirt path at map row 16 */}
      <Box args={[2.2, 0.16, 1.1]} position={[0, BASE + WALL_H + 0.3, FRONT + 0.4]} material={MAT.concrete} />
      {[-1, 1].map((s) => (
        <Box key={s} args={[0.12, BASE + WALL_H + 0.3, 0.12]} position={[s * 0.9, (BASE + WALL_H + 0.3) / 2, FRONT + 0.75]} material={MAT.metal} />
      ))}
      {/* Concrete step + gravel apron */}
      <Box args={[2.4, 0.16, 0.9]} position={[0, 0.08, FRONT + 0.5]} material={MAT.concrete} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, FRONT + 1.4]} receiveShadow material={MAT.concrete}>
        <planeGeometry args={[3.4, 1.4]} />
      </mesh>

      {/* ---- Planters so the modern box meets the meadow ---- */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 2.6, 0, FRONT + 1.1]}>
          <Box args={[1.3, 0.5, 0.7]} position={[0, 0.25, 0]} material={MAT.woodPale} />
          <Box args={[1.1, 0.3, 0.5]} position={[0, 0.6, 0]} material={MAT.hedge} />
        </group>
      ))}
      {/* One shrub + stones at the west corner — countryside fit */}
      <mesh position={[-W / 2 - 0.9, 0.4, FRONT - 0.6]} castShadow material={MAT.hedge}>
        <icosahedronGeometry args={[0.55, 0]} />
      </mesh>
      <mesh position={[-W / 2 - 0.5, 0.16, FRONT + 0.5]} rotation={[0.4, 1.1, 0]} castShadow>
        <icosahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial color="#9b958c" roughness={1} flatShading />
      </mesh>
    </group>
  )
}

/**
 * Phase 3.4B: this building is now modelled in Blender and shipped as
 * `technology_center.glb`. The GLB is authored in building-local coordinates, so
 * it drops in at the same anchor the procedural prototype used.
 * The procedural version remains as the error-boundary fallback.
 */
export function TechnologyCenter() {
  return (
    <GLBBuilding
      url={technology_centerUrl}
      position={[20, 0, -11.2]}
      fallback={TechnologyCenterProcedural}
    />
  )
}
