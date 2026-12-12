import { useMemo } from 'react'
import * as THREE from 'three'
import { BUILDINGS } from '../world/mapData'
import { MAP_TILES_H, MAP_TILES_W } from '../interaction/cameraTransitions'
import { Box, BuildingBase, GardenFence, Roof } from './BuildingDetails'
import { MAT } from './materials'
import { GLBBuilding } from './GLBBuilding'
import village_libraryUrl from '../assets/village_library.glb?url'

/**
 * Village Library — Phase 3.4.
 *
 * Identity: a timber reading house with TWO BIG front windows whose
 * glass reveals actual bookshelves (coloured spines on two shelves),
 * a wall lantern by the door, a hanging timber sign on a post, and a
 * fenced READING GARDEN west of the path with a bench, hedge and
 * flowers. Gable roof in slate blue — the silhouette argument is the
 * porch pent over the entrance plus the sign post.
 *
 * Placement derives from the shared BUILDINGS footprint
 * (tiles 8–17 × 9–14 → world x −28…−18, z −15…−9); the door faces the
 * dirt path at map row 15 (world z −9) — the same tile the hotspot
 * anchor (208, 240) marks.
 */

const F = BUILDINGS.find((b) => b.kind === 'library')!
const CX = F.tx + F.tw / 2 - MAP_TILES_W / 2 // −23 (door axis)
const CZ = F.ty + F.th / 2 - MAP_TILES_H / 2 // −12

const W = 8
const D = 4.4
const WALL_H = 3.4
const BASE = 0.5
const FRONT = D / 2 // south face, local z

/** One big window: dark interior, two shelves of coloured spines,
 *  glass pane and a timber frame with muntins. */
function BookWindow({ w, h, position }: { w: number; h: number; position: [number, number, number] }) {
  const books = useMemo(() => {
    // Deterministic spine layout: two shelves, varying width/height/colour.
    const mats = [MAT.bookRed, MAT.bookBlue, MAT.bookGreen, MAT.bookOchre]
    const list: { x: number; y: number; bw: number; bh: number; m: THREE.Material }[] = []
    let seed = 7
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (const shelf of [0, 1]) {
      let x = -w / 2 + 0.12
      while (x < w / 2 - 0.16) {
        const bw = 0.1 + rand() * 0.12
        if (x + bw > w / 2 - 0.1) break
        list.push({
          x: x + bw / 2,
          y: shelf === 0 ? -h * 0.24 : h * 0.06,
          bw,
          bh: shelf === 0 ? h * 0.34 : h * 0.36,
          m: mats[Math.floor(rand() * mats.length)],
        })
        x += bw + 0.015
      }
    }
    return list
  }, [w, h])

  return (
    <group position={position}>
      {/* Interior darkness behind the glass */}
      <mesh position={[0, 0, 0.01]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#37302a" roughness={1} />
      </mesh>
      {/* Shelf boards + book spines (in front of the wall, behind glass) */}
      {[-h * 0.06, h * 0.24].map((y) => (
        <Box
          key={y}
          args={[w - 0.1, 0.06, 0.16]}
          position={[0, y, 0.05]}
          material={MAT.woodLight}
          castShadow={false}
        />
      ))}
      {books.map((b, i) => (
        <Box
          key={i}
          args={[b.bw, b.bh, 0.12]}
          position={[b.x, b.y + b.bh / 2 - h * 0.06, 0.05]}
          material={b.m}
          castShadow={false}
        />
      ))}
      {/* Glass */}
      <mesh position={[0, 0, 0.14]} material={MAT.glass}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* Frame + muntins */}
      <Box args={[w + 0.22, 0.14, 0.2]} position={[0, h / 2 + 0.05, 0.1]} material={MAT.timberDark} />
      <Box args={[w + 0.22, 0.14, 0.2]} position={[0, -h / 2 - 0.05, 0.1]} material={MAT.timberDark} />
      {[-1, 1].map((s) => (
        <Box
          key={s}
          args={[0.14, h + 0.2, 0.2]}
          position={[(s * w) / 2, 0, 0.1]}
          material={MAT.timberDark}
        />
      ))}
      <Box args={[0.1, h, 0.18]} position={[0, 0, 0.12]} material={MAT.timber} castShadow={false} />
      <Box args={[w, 0.1, 0.18]} position={[0, h * 0.1, 0.12]} material={MAT.timber} castShadow={false} />
    </group>
  )
}

export function VillageLibraryProcedural() {
  const cx = CX
  const cz = CZ - 0.3 // front wall ≈ z −10.2, door step onto path row 15

  return (
    <group position={[cx, 0, cz]}>
      <BuildingBase w={W} d={D} />

      {/* Plank walls + timber frame */}
      <mesh position={[0, BASE + WALL_H / 2, 0]} material={MAT.woodPale} castShadow receiveShadow>
        <boxGeometry args={[W, WALL_H, D]} />
      </mesh>
      {/* Corner + mid posts on the visible faces */}
      {[-1, 0, 1].map((i) => (
        <Box key={`fp${i}`} args={[0.2, WALL_H, 0.2]} position={[(i * W) / 2, BASE + WALL_H / 2, FRONT]} material={MAT.timber} />
      ))}
      {[-1, 1].map((s) => (
        <Box key={`bp${s}`} args={[0.2, WALL_H, 0.2]} position={[(s * W) / 2, BASE + WALL_H / 2, -FRONT]} material={MAT.timber} />
      ))}
      {/* Sill + lintel bands */}
      <Box args={[W, 0.18, 0.16]} position={[0, BASE + 0.5, FRONT + 0.02]} material={MAT.timber} />
      <Box args={[W, 0.22, 0.18]} position={[0, BASE + WALL_H - 0.2, FRONT + 0.02]} material={MAT.timber} />
      {[-1, 1].map((s) => (
        <group key={`sw${s}`}>
          <Box args={[0.16, 0.2, D]} position={[s * (W / 2 + 0.02), BASE + WALL_H - 0.2, 0]} material={MAT.timber} />
          <Box args={[0.14, 0.16, D]} position={[s * (W / 2 + 0.02), BASE + 0.5, 0]} material={MAT.timber} />
        </group>
      ))}

      <Roof w={W} d={D} baseY={BASE + WALL_H} overhang={0.7} roofMat={MAT.roof} detail snowName="VillageLibrary" />

      {/* ---- The big book windows ---- */}
      <BookWindow w={2.3} h={1.9} position={[-2.35, BASE + 1.95, FRONT + 0.03]} />
      <BookWindow w={2.3} h={1.9} position={[2.35, BASE + 1.95, FRONT + 0.03]} />
      {/* Side window (east face the orbit camera sees) */}
      <group position={[W / 2 + 0.03, BASE + 2.0, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        <BookWindow w={1.5} h={1.4} position={[0, 0, 0]} />
      </group>

      {/* ---- Entrance: recessed door + porch pent ---- */}
      <group position={[0, BASE + 1.3, FRONT - 0.06]}>
        <Box args={[1.6, 2.4, 0.12]} position={[0, 0, 0]} material={MAT.timberDark} />
        <mesh position={[0, -0.05, 0.07]} material={MAT.door}>
          <planeGeometry args={[1.3, 2.2]} />
        </mesh>
        {/* Small shelf of returned books beside the door */}
        <Box args={[0.5, 0.7, 0.3]} position={[1.15, -0.8, 0.16]} material={MAT.timber} />
        <Box args={[0.44, 0.06, 0.26]} position={[1.15, -0.4, 0.16]} material={MAT.woodLight} castShadow={false} />
        <Box args={[0.16, 0.3, 0.1]} position={[1.05, -0.2, 0.16]} material={MAT.bookBlue} castShadow={false} />
        <Box args={[0.14, 0.26, 0.1]} position={[1.24, -0.22, 0.16]} material={MAT.bookRed} castShadow={false} />
      </group>
      {/* Door step onto the path */}
      <Box args={[2.0, 0.18, 0.7]} position={[0, 0.09, FRONT + 0.35]} material={MAT.stone} />
      {/* Porch pent over the door */}
      <group position={[0, BASE + WALL_H + 0.1, FRONT + 0.5]}>
        <Box args={[2.6, 0.14, 1.3]} position={[0, 0.34, 0]} rotation={[-0.3, 0, 0]} material={MAT.roof} />
        <Box args={[2.6, 0.16, 0.14]} position={[0, 0.1, 0.62]} material={MAT.roofEdge} />
        {[-1, 1].map((s) => (
          <Box key={s} args={[0.14, 0.9, 0.14]} position={[s * 1.05, -0.2, 0.45]} rotation={[0.5, 0, 0]} material={MAT.timberDark} />
        ))}
      </group>

      {/* ---- Wall lantern by the door ---- */}
      <group position={[1.7, BASE + 2.6, FRONT + 0.05]}>
        <Box args={[0.5, 0.1, 0.1]} position={[0, 0.2, 0.1]} material={MAT.metalDark} />
        <Box args={[0.3, 0.4, 0.3]} position={[0.18, -0.05, 0.2]} material={MAT.lantern} />
        <Box args={[0.38, 0.08, 0.38]} position={[0.18, 0.18, 0.2]} material={MAT.metalDark} />
      </group>

      {/* ---- Hanging sign on a post (path side) ---- */}
      <group position={[3.6, 0, FRONT + 1.2]}>
        <Box args={[0.16, 2.3, 0.16]} position={[0, 1.15, 0]} material={MAT.timberDark} />
        <Box args={[1.5, 0.8, 0.12]} position={[-0.5, 1.85, 0]} material={MAT.woodLight} />
        <Box args={[1.24, 0.1, 0.06]} position={[-0.5, 2.0, 0.07]} material={MAT.timberDark} castShadow={false} />
        <Box args={[0.9, 0.1, 0.06]} position={[-0.67, 1.78, 0.07]} material={MAT.timberDark} castShadow={false} />
        <Box args={[1.7, 0.14, 0.3]} position={[-0.5, 2.32, 0]} material={MAT.roof} />
      </group>

      {/* ---- Dirt apron: door → village path (map row 15) ---- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, FRONT + 1.05]} receiveShadow material={MAT.path}>
        <planeGeometry args={[2.0, 1.6]} />
      </mesh>

      {/* ---- Reading garden (west of the path, south of the building) ---- */}
      <group>
        <GardenFence
          points={[
            [cx - 4.6, cz + 3.9],
            [cx - 4.6, cz + 1.9],
            [cx - 1.6, cz + 1.9],
            [cx - 1.6, cz + 3.9],
          ]}
        />
        {/* Bench facing the path */}
        <group position={[cx - 3.1, 0, cz + 3.0]} rotation={[0, Math.PI / 2, 0]}>
          <Box args={[1.7, 0.1, 0.5]} position={[0, 0.62, 0]} material={MAT.woodLight} />
          <Box args={[1.7, 0.5, 0.08]} position={[0, 0.95, -0.24]} material={MAT.woodLight} />
          {[-1, 1].map((s) => (
            <Box key={s} args={[0.1, 0.6, 0.44]} position={[s * 0.72, 0.3, 0]} material={MAT.timberDark} />
          ))}
        </group>
        {/* Clipped hedge along the garden's south edge */}
        <Box args={[2.7, 0.5, 0.4]} position={[cx - 3.1, 0.25, cz + 3.75]} material={MAT.hedge} />
        {/* Flower dots */}
        {[
          [-4.2, 2.3],
          [-3.6, 2.15],
          [-2.4, 2.3],
          [-2.0, 3.4],
        ].map(([ox, oz], i) => (
          <mesh key={i} position={[cx + ox, 0.2, cz + oz]} castShadow>
            <sphereGeometry args={[0.14, 6, 5]} />
            <meshStandardMaterial color={i % 2 ? '#f7b6c9' : '#f6e27a'} roughness={1} />
          </mesh>
        ))}
        {/* Reading stones */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[cx - 3.1 + (i % 2 ? 0.3 : -0.3), 0.05, cz + 2.1 + i * 0.55]}
            rotation={[-Math.PI / 2, 0, i]}
            material={i % 2 ? MAT.stone : MAT.stoneDark}
            receiveShadow
          >
            <circleGeometry args={[0.36, 7]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/**
 * Phase 3.4B: this building is now modelled in Blender and shipped as
 * `village_library.glb`. The GLB is authored in building-local coordinates, so
 * it drops in at the same anchor the procedural prototype used.
 * The procedural version remains as the error-boundary fallback.
 */
export function VillageLibrary() {
  return (
    <GLBBuilding
      url={village_libraryUrl}
      position={[-23, 0, -12.3]}
      fallback={VillageLibraryProcedural}
    />
  )
}
