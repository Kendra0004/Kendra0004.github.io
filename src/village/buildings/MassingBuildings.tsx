import { useMemo } from 'react'
import * as THREE from 'three'
import { BUILDINGS } from '../world/mapData'
import { BuildingBase, Roof } from './BuildingDetails'
import { MAP_TILES_H, MAP_TILES_W } from '../interaction/cameraTransitions'

/**
 * The two DECORATIVE cottages (Phase 4 upgrade): foundation + plaster
 * walls under a full timber frame (corner posts, mid posts, head
 * bands), a detailed gable roof with a stone chimney, a framed door
 * with a step, and framed windows — placed at their exact map
 * footprints from the shared BUILDINGS data. Still fully procedural:
 * no GLB, no bundle cost.
 *
 * Phase 3.4: the five portfolio buildings now have detailed prototypes
 * of their own (VillageLibrary, TechnologyCenter, InventorsWorkshop,
 * the five Phase 3.4 buildings) — this module only fills the village
 * with non-interactive neighbours.
 */

const PALETTE: Record<string, { wall: string; roof: string }> = {
  'cottage-a': { wall: '#ecdfc9', roof: '#5d6b57' },
  'cottage-b': { wall: '#ecdfc9', roof: '#65604f' },
}

const COTTAGES = ['cottage-a', 'cottage-b']

export function MassingBuildings() {
  const entries = useMemo(
    () =>
      BUILDINGS.filter((b) => COTTAGES.includes(b.kind)).map((b) => {
        const w = Math.max(4, b.tw - 2.5)
        const d = Math.max(3, b.th - 1.5)
        return {
          kind: b.kind,
          w,
          d,
          cx: b.tx + b.tw / 2 - MAP_TILES_W / 2,
          cz: b.ty + b.th / 2 - MAP_TILES_H / 2,
          palette: PALETTE[b.kind] ?? PALETTE['cottage-a'],
        }
      }),
    [],
  )

  // One material set per palette entry — cheap and reusable.
  const materials = useMemo(() => {
    const map = new Map<
      string,
      {
        wall: THREE.MeshStandardMaterial
        roof: THREE.MeshStandardMaterial
        timber: THREE.MeshStandardMaterial
        chimney: THREE.MeshStandardMaterial
        step: THREE.MeshStandardMaterial
      }
    >()
    for (const e of entries) {
      const key = `${e.palette.wall}|${e.palette.roof}`
      if (!map.has(key)) {
        map.set(key, {
          wall: new THREE.MeshStandardMaterial({ color: e.palette.wall, roughness: 0.95 }),
          roof: new THREE.MeshStandardMaterial({ color: e.palette.roof, roughness: 0.85 }),
          timber: new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.9 }),
          chimney: new THREE.MeshStandardMaterial({ color: '#8d8378', roughness: 1 }),
          step: new THREE.MeshStandardMaterial({ color: '#a8a094', roughness: 1 }),
        })
      }
    }
    return map
  }, [entries])

  return (
    <group>
      {entries.map((e) => {
        const mats = materials.get(`${e.palette.wall}|${e.palette.roof}`)!
        const wallH = 3.1
        const baseY = 0.5 + wallH
        const rise = (e.d / 2 + 0.55) * Math.tan(0.52) // matches Roof's pitch
        // Facade proportions scale with the cottage width so the
        // narrow cottage (w 3.5) never overlaps door/window trim.
        const doorW = Math.min(1.3, e.w * 0.3)
        const doorH = 2.1
        const winW = Math.min(1.2, e.w * 0.24)
        const winX = doorW / 2 + 0.24 + winW / 2
        const winY = 2.25
        return (
          <group key={e.kind} position={[e.cx, 0, e.cz]}>
            <BuildingBase w={e.w} d={e.d} />
            <mesh position={[0, 0.5 + wallH / 2, 0]} material={mats.wall} castShadow receiveShadow>
              <boxGeometry args={[e.w, wallH, e.d]} />
            </mesh>

            {/* Timber frame: corner posts + head band. (Mid posts are
                skipped on the street face — the cottage is too narrow
                for posts beside a door with flanking windows.) */}
            {[-1, 1].map((sx) =>
              [-1, 1].map((sz) => (
                <mesh
                  key={`c${sx}${sz}`}
                  material={mats.timber}
                  castShadow
                  position={[(sx * e.w) / 2, 0.5 + wallH / 2, (sz * e.d) / 2]}
                >
                  <boxGeometry args={[0.18, wallH, 0.18]} />
                </mesh>
              )),
            )}
            <mesh material={mats.timber} castShadow position={[0, baseY - 0.12, 0]}>
              <boxGeometry args={[e.w + 0.04, 0.18, e.d + 0.04]} />
            </mesh>

            {/* Roof with close-up detail (rafters, bargeboards…). */}
            <Roof
              w={e.w}
              d={e.d}
              baseY={baseY}
              overhang={0.55}
              roofMat={mats.roof}
              detail
              snowName={e.kind}
            />

            {/* Stone chimney punching through the ridge slope. */}
            <mesh
              material={mats.chimney}
              castShadow
              position={[e.w * 0.26, baseY + (rise + 0.8) / 2 - 0.4, 0]}
            >
              <boxGeometry args={[0.46, rise + 0.8, 0.46]} />
            </mesh>
            <mesh material={mats.timber} castShadow={false} position={[e.w * 0.26, baseY + rise + 0.44, 0]}>
              <boxGeometry args={[0.58, 0.1, 0.58]} />
            </mesh>

            {/* Framed door + step (south face), sized to the facade. */}
            <mesh material={mats.timber} castShadow position={[0, 0.5 + doorH / 2, e.d / 2 + 0.02]}>
              <boxGeometry args={[doorW + 0.16, doorH + 0.14, 0.08]} />
            </mesh>
            <mesh position={[0, 0.5 + doorH / 2, e.d / 2 + 0.07]}>
              <planeGeometry args={[doorW, doorH]} />
              <meshStandardMaterial color="#6b4a33" roughness={0.9} />
            </mesh>
            <mesh material={mats.step} receiveShadow position={[0, 0.11, e.d / 2 + 0.32]}>
              <boxGeometry args={[doorW + 0.5, 0.22, 0.6]} />
            </mesh>

            {/* Flanking framed windows + sills (sized so nothing
                overlaps on the narrow facade). */}
            {[-1, 1].map((s) => (
              <group key={`w${s}`}>
                <mesh material={mats.timber} position={[s * winX, winY, e.d / 2 + 0.02]}>
                  <boxGeometry args={[winW + 0.14, 1.1, 0.06]} />
                </mesh>
                <mesh position={[s * winX, winY, e.d / 2 + 0.06]}>
                  <planeGeometry args={[winW, 0.96]} />
                  <meshStandardMaterial
                    color="#ffe9c4"
                    roughness={0.4}
                    emissive="#ffd9a0"
                    emissiveIntensity={0.3}
                  />
                </mesh>
                {/* Sill */}
                <mesh material={mats.timber} position={[s * winX, winY - 0.6, e.d / 2 + 0.05]}>
                  <boxGeometry args={[winW + 0.24, 0.1, 0.14]} />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}
    </group>
  )
}
