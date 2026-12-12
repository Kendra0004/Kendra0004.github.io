import { BUILDINGS } from '../world/mapData'
import { MAP_TILES_H, MAP_TILES_W } from '../interaction/cameraTransitions'
import { Box, BuildingBase, Roof } from './BuildingDetails'
import { MAT } from './materials'
import { GLBBuilding } from './GLBBuilding'
import inventors_workshopUrl from '../assets/inventors_workshop.glb?url'

/**
 * Inventor's Workshop — Phase 3.4.
 *
 * Identity: a working shop, not a house — plank walls under a brown
 * shingle gable, a STOVEPIPE breaking the roofline, three multi-pane
 * workshop windows with tool silhouettes hanging behind the glass, a
 * sliding barn door standing half-open over a warm interior glow, and
 * an open EAST LEAN-TO sheltering the exterior work area: workbench
 * with vise, sawhorse, stacked crates, barrel and a log pile.
 *
 * Placement derives from the shared BUILDINGS footprint
 * (tiles 52–63 × 24–28 → world x 16…28, z 0…5); the door faces the
 * dirt path at map row 29 (world z 5) — the tile the hotspot anchor
 * (928, 464) marks.
 */

const F = BUILDINGS.find((b) => b.kind === 'workshop')!
const CX = F.tx + F.tw / 2 - MAP_TILES_W / 2 // 22 (door axis)
const CZ = F.ty + F.th / 2 - MAP_TILES_H / 2 // 2.5

const W = 7
const D = 4
const WALL_H = 3.2
const BASE = 0.5
const FRONT = D / 2

/** Multi-pane workshop window with tool silhouettes behind the glass. */
function WorkshopWindow({ w, h, tools = true }: { w: number; h: number; tools?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0, 0.01]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#3a332b" roughness={1} />
      </mesh>
      {tools ? (
        <group>
          {/* Hanging hammer */}
          <Box args={[0.09, 0.5, 0.08]} position={[-w * 0.26, h * 0.1, 0.05]} material={MAT.metalDark} castShadow={false} />
          <Box args={[0.3, 0.12, 0.1]} position={[-w * 0.26, h * 0.3, 0.05]} material={MAT.metal} castShadow={false} />
          {/* Wrench */}
          <Box args={[0.1, 0.55, 0.07]} position={[0, h * 0.08, 0.05]} rotation={[0, 0, 0.3]} material={MAT.metal} castShadow={false} />
          {/* Saw blade */}
          <Box args={[0.6, 0.16, 0.05]} position={[w * 0.22, h * 0.14, 0.05]} rotation={[0, 0, -0.2]} material={MAT.rail} castShadow={false} />
          {/* Shelf with jars */}
          <Box args={[w - 0.3, 0.06, 0.14]} position={[0, -h * 0.16, 0.05]} material={MAT.woodLight} castShadow={false} />
          <Box args={[0.16, 0.22, 0.12]} position={[-w * 0.2, -h * 0.05, 0.05]} material={MAT.bookOchre} castShadow={false} />
          <Box args={[0.14, 0.18, 0.12]} position={[w * 0.05, -h * 0.07, 0.05]} material={MAT.bookGreen} castShadow={false} />
        </group>
      ) : null}
      {/* Glass */}
      <mesh position={[0, 0, 0.13]} material={MAT.glass}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* Frame + 2×3 muntin grid */}
      <Box args={[w + 0.2, 0.13, 0.18]} position={[0, h / 2 + 0.05, 0.08]} material={MAT.timberDark} />
      <Box args={[w + 0.2, 0.13, 0.18]} position={[0, -h / 2 - 0.05, 0.08]} material={MAT.timberDark} />
      {[-1, 1].map((s) => (
        <Box key={s} args={[0.13, h + 0.2, 0.18]} position={[(s * w) / 2, 0, 0.08]} material={MAT.timberDark} />
      ))}
      {[-1, 1].map((s) => (
        <Box key={`v${s}`} args={[0.07, h, 0.15]} position={[(s * w) / 6, 0, 0.1]} material={MAT.timber} castShadow={false} />
      ))}
      <Box args={[w, 0.07, 0.15]} position={[0, 0, 0.1]} material={MAT.timber} castShadow={false} />
    </group>
  )
}

export function InventorsWorkshopProcedural() {
  const mainX = CX - 2 // main body sits west; the lean-to reaches east (door axis = CX)
  const cz = CZ - 0.5 // front wall ≈ z 4, door step onto path row 29
  const leanTop = BASE + WALL_H - 0.5
  const leanOuter = mainX + W / 2 + 2.7 // east edge of the lean-to

  return (
    <group>
      {/* ================= Main body ================= */}
      <group position={[mainX, 0, cz]}>
        <BuildingBase w={W} d={D} />
        {/* Plank walls */}
        <mesh position={[0, BASE + WALL_H / 2, 0]} material={MAT.woodPale} castShadow receiveShadow>
          <boxGeometry args={[W, WALL_H, D]} />
        </mesh>
        {/* Plank grooves — thin horizontal strips on both visible faces */}
        {[1, 2, 3, 4].map((i) => (
          <group key={i}>
            <Box args={[W + 0.04, 0.05, 0.04]} position={[0, BASE + i * 0.62, FRONT + 0.02]} material={MAT.timber} castShadow={false} />
            <Box args={[0.04, 0.05, D + 0.04]} position={[W / 2 + 0.02, BASE + i * 0.62, 0]} material={MAT.timber} castShadow={false} />
          </group>
        ))}
        {/* Corner posts */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <Box
              key={`c${sx}${sz}`}
              args={[0.22, WALL_H, 0.22]}
              position={[(sx * W) / 2, BASE + WALL_H / 2, (sz * D) / 2]}
              material={MAT.timber}
            />
          )),
        )}

        <Roof w={W} d={D} baseY={BASE + WALL_H} overhang={0.6} roofMat={MAT.shingle} detail snowName="InventorsWorkshop" />

        {/* Stovepipe breaking the roofline (north slope) */}
        <group position={[-1.8, BASE + WALL_H + 0.7, -0.9]}>
          <mesh position={[0, 0.5, 0]} castShadow material={MAT.metalDark}>
            <cylinderGeometry args={[0.16, 0.18, 1.6, 8]} />
          </mesh>
          <mesh position={[0, 1.36, 0]} castShadow material={MAT.metal}>
            <coneGeometry args={[0.3, 0.3, 8]} />
          </mesh>
        </group>

        {/* ---- Workshop windows (tool silhouettes behind glass) ---- */}
        <group position={[-2.2, BASE + 2.0, FRONT + 0.03]}>
          <WorkshopWindow w={1.5} h={1.4} />
        </group>
        <group position={[0.2, BASE + 2.0, FRONT + 0.03]}>
          <WorkshopWindow w={1.5} h={1.4} />
        </group>
        {/* East wall window (faces the lean-to) */}
        <group position={[W / 2 + 0.03, BASE + 2.0, -0.6]} rotation={[0, Math.PI / 2, 0]}>
          <WorkshopWindow w={1.3} h={1.3} tools={false} />
        </group>

        {/* ---- Sliding barn door, half open over a warm interior ---- */}
        <group position={[2.1, BASE + 1.35, FRONT - 0.02]}>
          {/* Track rail */}
          <Box args={[2.6, 0.12, 0.1]} position={[0, 1.35, 0.06]} material={MAT.metalDark} castShadow={false} />
          {/* Dark interior + warm glow deep inside */}
          <mesh position={[0, 0, 0.01]} receiveShadow>
            <planeGeometry args={[1.9, 2.5]} />
            <meshStandardMaterial color="#39302a" roughness={1} />
          </mesh>
          <mesh position={[-0.3, -0.1, 0.03]} material={MAT.lantern}>
            <planeGeometry args={[1.0, 1.7]} />
          </mesh>
          {/* Door panel slid to the west, leaving the east half open */}
          <group position={[-1.15, 0, 0.1]}>
            <Box args={[1.5, 2.5, 0.1]} position={[0, 0, 0]} material={MAT.timber} />
            {[0, 1, 2, 3].map((i) => (
              <Box key={i} args={[0.07, 2.4, 0.05]} position={[-0.56 + i * 0.37, 0, 0.07]} material={MAT.timberDark} castShadow={false} />
            ))}
            {/* Z-brace */}
            <Box args={[1.4, 0.12, 0.05]} position={[0, 0.7, 0.08]} material={MAT.timberDark} castShadow={false} />
            <Box args={[1.4, 0.12, 0.05]} position={[0, -0.7, 0.08]} material={MAT.timberDark} castShadow={false} />
            <Box args={[0.12, 1.6, 0.05]} position={[0, 0, 0.08]} rotation={[0, 0, 0.7]} material={MAT.timberDark} castShadow={false} />
          </group>
        </group>
        {/* Threshold step */}
        <Box args={[2.2, 0.16, 0.6]} position={[2.1, 0.08, FRONT + 0.3]} material={MAT.stone} />
      </group>

      {/* ================= East lean-to + work bay ================= */}
      <group>
        {/* Shed roof sloping down to the east, tied into the main wall */}
        <Box
          args={[3.4, 0.16, D + 0.6]}
          position={[mainX + W / 2 + 1.55, leanTop + 0.42, cz]}
          rotation={[0, 0, -0.34]}
          material={MAT.shingle}
        />
        <Box
          args={[3.4, 0.16, 0.16]}
          position={[mainX + W / 2 + 1.55, leanTop + 0.42, cz + (D + 0.6) / 2 - 0.08]}
          rotation={[0, 0, -0.34]}
          material={MAT.timberDark}
        />
        {/* Outer posts holding the low edge */}
        {[cz - D / 2 + 0.3, cz + D / 2 - 0.3].map((z, i) => (
          <Box
            key={i}
            args={[0.2, leanTop - 0.1, 0.2]}
            position={[leanOuter - 0.3, (leanTop - 0.1) / 2, z]}
            material={MAT.timberDark}
          />
        ))}
        {/* Tie beam */}
        <Box
          args={[0.18, 0.18, D]}
          position={[leanOuter - 0.3, leanTop - 0.1, cz]}
          material={MAT.timber}
        />

        {/* ---- Exterior work area under the bay ---- */}
        {/* Workbench with vise */}
        <group position={[mainX + W / 2 + 1.4, 0, cz - 0.7]}>
          <Box args={[2.2, 0.14, 0.9]} position={[0, 1.05, 0]} material={MAT.woodPale} />
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <Box key={`l${sx}${sz}`} args={[0.12, 1.0, 0.12]} position={[sx * 0.95, 0.5, sz * 0.35]} material={MAT.timberDark} />
            )),
          )}
          {/* Vise on the near corner */}
          <Box args={[0.3, 0.24, 0.3]} position={[0.85, 1.24, 0.25]} material={MAT.metalDark} />
          <Box args={[0.34, 0.1, 0.12]} position={[0.85, 1.36, 0.42]} material={MAT.metal} />
          {/* Bench tools */}
          <Box args={[0.5, 0.08, 0.14]} position={[-0.5, 1.16, 0.1]} rotation={[0, 0.4, 0]} material={MAT.metal} />
          <Box args={[0.14, 0.1, 0.4]} position={[0.1, 1.16, -0.15]} material={MAT.bookRed} />
        </group>

        {/* Sawhorse south of the bench */}
        <group position={[mainX + W / 2 + 1.6, 0, cz + 1.6]}>
          <Box args={[1.4, 0.12, 0.3]} position={[0, 0.9, 0]} material={MAT.woodLight} />
          {[-1, 1].map((s) => (
            <Box key={s} args={[0.1, 0.9, 0.1]} position={[s * 0.5, 0.45, 0]} rotation={[0, 0, s * 0.25]} material={MAT.timberDark} />
          ))}
          {/* Saw resting on it */}
          <Box args={[1.1, 0.1, 0.04]} position={[0.1, 1.0, 0.05]} rotation={[0, 0, 0.12]} material={MAT.rail} />
        </group>

        {/* Crates stacked at the bay's north end */}
        <group position={[leanOuter - 1.0, 0, cz - D / 2 - 0.9]}>
          <Box args={[0.9, 0.8, 0.9]} position={[0, 0.4, 0]} material={MAT.woodLight} />
          <Box args={[0.9, 0.1, 0.9]} position={[0, 0.4, 0]} material={MAT.timberDark} castShadow={false} />
          <Box args={[0.7, 0.6, 0.7]} position={[0.1, 1.1, 0.05]} rotation={[0, 0.3, 0]} material={MAT.woodPale} />
        </group>

        {/* Barrel */}
        <group position={[leanOuter - 0.9, 0, cz + D / 2 + 0.6]}>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow material={MAT.metal}>
            <cylinderGeometry args={[0.4, 0.36, 1.0, 10]} />
          </mesh>
          {[0.25, 0.75].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={MAT.metalDark}>
              <cylinderGeometry args={[0.42, 0.42, 0.08, 10]} />
            </mesh>
          ))}
        </group>

        {/* Log pile north of the bay */}
        <group position={[mainX + W / 2 + 0.9, 0, cz - D / 2 - 1.0]}>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              position={[i * 0.42 - 0.42, 0.24 + (i === 1 ? 0.4 : 0), 0]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
              material={MAT.timber}
            >
              <cylinderGeometry args={[0.2, 0.2, 1.1, 7]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================= Yard details ================= */}
      {/* Dirt apron: door → village path (map row 29) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mainX + 2.1, 0.05, cz + FRONT + 1.0]} receiveShadow material={MAT.path}>
        <planeGeometry args={[2.0, 1.6]} />
      </mesh>
      {/* Chalk-ground stones + a yard lamp of crates */}
      <mesh position={[mainX - W / 2 - 0.8, 0.18, cz + FRONT + 0.7]} rotation={[0.3, 0.8, 0]} castShadow>
        <icosahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#9b958c" roughness={1} flatShading />
      </mesh>
      <Box args={[0.7, 0.5, 0.7]} position={[mainX - W / 2 - 1.5, 0.25, cz + FRONT + 0.3]} rotation={[0, 0.5, 0]} material={MAT.woodLight} />
    </group>
  )
}

/**
 * Phase 3.4B: this building is now modelled in Blender and shipped as
 * `inventors_workshop.glb`. The GLB is authored in building-local coordinates, so
 * it drops in at the same anchor the procedural prototype used.
 * The procedural version remains as the error-boundary fallback.
 */
export function InventorsWorkshop() {
  return (
    <GLBBuilding
      url={inventors_workshopUrl}
      position={[20, 0, 2.0]}
      fallback={InventorsWorkshopProcedural}
    />
  )
}
