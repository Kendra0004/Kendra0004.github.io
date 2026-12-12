import { useCallback, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { MAP_HEIGHT, MAP_WIDTH, parseTerrain } from '../world/mapData'
import {
  WATER_SURFACE_Y,
  buildPondGeometry,
  buildRiverGeometry,
  buildShoreGeometry,
  riverNorth,
  riverSouth,
  type MeshData,
} from '../world/river'
import type { TerrainId } from '../world/types'
import { useSeasonConfig } from '../season/seasonHooks'
import { useReducedMotion } from '../../state/useReducedMotion'

/**
 * Ground for the 3D village, generated from the SAME map data the 2D
 * renderer uses — paths, the river and the bridge line up with the
 * established layout by construction.
 *
 * - one meadow plane (extends past the map so there are no edges),
 * - an InstancedMesh of unit quads for every non-grass tile
 *   (dirt paths, water, bridge deck), one draw call,
 * - deterministic per-tile colour jitter so the field never looks flat.
 */

interface SeasonColors {
  grass: string
  path: string
  bridge: string
}

function terrainColor(id: TerrainId, tx: number, ty: number, c: SeasonColors): string | null {
  switch (id) {
    case 'path':
      return c.path
    case 'bridge':
      return c.bridge
    case 'grass':
      // Deterministic jitter: alternate two close grass tones per tile.
      return (tx + ty) % 2 === 0 ? c.grass : c.grass
    case 'flowers':
      // Grass base under the flower dots (dots are instanced in Scenery).
      return (tx + ty) % 2 === 0 ? c.grass : c.grass
    default:
      // 'water' is NOT tile-quad work any more — the river and pond
      // render as one smooth surface (see world/river.ts).
      return null
  }
}

/** Seeded mulberry32 — stable scatter across renders. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function Terrain() {
  const config = useSeasonConfig()
  const seasonColors: SeasonColors = useMemo(
    () => ({
      grass: config.grass,
      path: config.path,
      bridge: config.bridge,
    }),
    [config.grass, config.path, config.bridge],
  )
  const terrain = useMemo(() => parseTerrain(), [])
  const meshRef = useRef<THREE.InstancedMesh>(null)

  // Only non-grass, non-water tiles need quads — the meadow plane is
  // the grass, and world/river.ts renders the water as one surface.
  const spots = useMemo(() => {
    const list: { tx: number; ty: number; id: TerrainId }[] = []
    for (let ty = 0; ty < MAP_HEIGHT; ty++) {
      for (let tx = 0; tx < MAP_WIDTH; tx++) {
        const id = terrain[ty * MAP_WIDTH + tx]
        if (id === 'grass' || id === 'backdrop' || id === 'water') continue
        list.push({ tx, ty, id })
      }
    }
    return list
  }, [terrain])

  const colors = useMemo(() => {
    const rand = mulberry32(1337)
    return spots.map((s) => {
      const base = terrainColor(s.id, s.tx, s.ty, seasonColors)
      if (!base) return null
      const c = new THREE.Color(base)
      // ±4% lightness jitter so the field never looks flat.
      const j = 0.96 + rand() * 0.08
      c.multiplyScalar(j)
      return c
    })
  }, [spots, seasonColors])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || meshRef.current === mesh) return
    const dummy = new THREE.Object3D()
    spots.forEach((s, i) => {
      // 1 scene unit = 1 map tile (same convention as cameraTransitions).
      const worldX = s.tx + 0.5 - MAP_WIDTH / 2
      const worldZ = s.ty + 0.5 - MAP_HEIGHT / 2
      const y = s.id === 'bridge' ? 0.12 : 0.02
      dummy.position.set(worldX, y, worldZ)
      dummy.rotation.x = -Math.PI / 2
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      const c = colors[i]
      if (c) mesh.setColorAt(i, c)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    meshRef.current = mesh
  }

  return (
    <group>
      {/* Meadow — a diamond rotated 45° so its far edge runs along a
          line of constant (x + z), which the isometric camera projects
          as a perfectly HORIZONTAL horizon. The edge sits one tile past
          the map's deep corner (x + z = −60); beyond it the transparent
          sky shows through. Sized to cover every viewport framing,
          including the tall mobile portrait. */}
      <mesh
        rotation={[-Math.PI / 2, 0, Math.PI / 4]}
        position={[45, 0, 45]}
        receiveShadow
      >
        <planeGeometry args={[198, 212]} />
        <meshStandardMaterial color={config.grass} roughness={1} />
      </mesh>
      <instancedMesh
        key={seasonColors.grass + '|' + seasonColors.path}
        ref={fill}
        args={[undefined, undefined, spots.length]}
        receiveShadow
        castShadow={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      {config.snow ? <SnowPaths spots={spots} /> : null}
      <RiverWater />
      <Shore />
    </group>
  )
}

/** Shore strip sits between the meadow (0) and the lowest wave (0.022). */
const SHORE_Y = 0.016

function toGeometry(data: MeshData): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1))
  geo.computeVertexNormals()
  return geo
}

type CompileShader = { uniforms: Record<string, { value: number }>; vertexShader: string }

/**
 * Time uniforms of compiled water shaders. Module-scope on purpose:
 * both water meshes share the wave clock, and the holder list is not
 * derived from any hook argument (the lint rule guards those).
 */
const waterTimeUniforms = new Set<{ value: number }>()

/**
 * The river + pond as ONE smooth seasonal surface (world/river.ts
 * supplies the organic outline; the map rows stay untouched).
 *
 * Gentle surface movement: a tiny two-band sine wave is injected into
 * the vertex shader (uniform uTime), so the water breathes without any
 * per-frame CPU work. Highlights stay restrained (roughness 0.45, a
 * hint of metalness) — soft sun glints, no mirror. Frozen entirely
 * under prefers-reduced-motion.
 */
function RiverWater() {
  const config = useSeasonConfig()
  const reduced = useReducedMotion()
  const riverGeo = useMemo(() => toGeometry(buildRiverGeometry()), [])
  const pondGeo = useMemo(() => toGeometry(buildPondGeometry()), [])

  const onBeforeCompile = useCallback((shader: CompileShader) => {
    shader.uniforms.uTime = { value: 0 }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n        transformed.y += 0.016 * sin(position.x * 0.7 + uTime * 1.1) + 0.012 * sin(position.z * 1.3 - uTime * 0.8);',
      )
    waterTimeUniforms.add(shader.uniforms.uTime)
  }, [])

  useFrame((state) => {
    if (reduced) return
    for (const u of waterTimeUniforms) u.value = state.clock.elapsedTime
  })

  const material = (
    <meshStandardMaterial
      color={config.water}
      roughness={0.45}
      metalness={0.05}
      side={THREE.DoubleSide}
      onBeforeCompile={onBeforeCompile}
    />
  )

  return (
    <group>
      <mesh geometry={riverGeo} position={[0, WATER_SURFACE_Y, 0]} receiveShadow>
        {material}
      </mesh>
      <mesh geometry={pondGeo} position={[0, WATER_SURFACE_Y, 0]} receiveShadow>
        {material}
      </mesh>
    </group>
  )
}

/** Damp-earth rim along the banks — the subtle shoreline. */
function Shore() {
  const geo = useMemo(() => toGeometry(buildShoreGeometry()), [])
  return (
    <mesh geometry={geo} position={[0, SHORE_Y, 0]}>
      <meshStandardMaterial color="#7a7461" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  )
}

/**
 * Winter: partial snow cover over the path and bridge tiles. The
 * snow quads are slightly inset, so a rim of the underlying path
 * material stays visible (snow-covered paths, not painted-over ones).
 */
function SnowPaths({ spots }: { spots: { tx: number; ty: number; id: TerrainId }[] }) {
  const snowSpots = useMemo(
    () => spots.filter((s) => s.id === 'path' || s.id === 'bridge'),
    [spots],
  )
  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return
    const dummy = new THREE.Object3D()
    snowSpots.forEach((s, i) => {
      const worldX = s.tx + 0.5 - MAP_WIDTH / 2
      const worldZ = s.ty + 0.5 - MAP_HEIGHT / 2
      const y = s.id === 'bridge' ? 0.135 : 0.035
      dummy.position.set(worldX, y, worldZ)
      dummy.rotation.x = -Math.PI / 2
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  if (snowSpots.length === 0) return null
  return (
    <instancedMesh ref={fill} args={[undefined, undefined, snowSpots.length]} receiveShadow>
      <planeGeometry args={[0.84, 0.84]} />
      <meshStandardMaterial color="#eef3f7" roughness={1} />
    </instancedMesh>
  )
}

/** Grass tufts + pebbles scattered deterministically over grass tiles. */
export function Grass() {
  const config = useSeasonConfig()
  const terrain = useMemo(() => parseTerrain(), [])
  const tuft = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.16, 0.5, 4)
    geo.translate(0, 0.25, 0)
    return geo
  }, [])
  const spots = useMemo(() => {
    const rand = mulberry32(2026)
    const list: { x: number; z: number; s: number; r: number; c: number }[] = []
    const homeMinTx = 10,
      homeMaxTx = 24,
      homeMinTy = 21,
      homeMaxTy = 29
    for (let ty = 4; ty < MAP_HEIGHT; ty++) {
      for (let tx = 0; tx < MAP_WIDTH; tx++) {
        const id = terrain[ty * MAP_WIDTH + tx]
        if (id !== 'grass') continue
        // Keep the My Home plot clear — its garden owns that ground.
        if (tx >= homeMinTx && tx <= homeMaxTx && ty >= homeMinTy && ty <= homeMaxTy)
          continue
        if (rand() > 0.14) continue
        list.push({
          x: tx + 0.5 + (rand() - 0.5) * 0.8 - MAP_WIDTH / 2,
          z: ty + 0.5 + (rand() - 0.5) * 0.8 - MAP_HEIGHT / 2,
          s: 0.7 + rand() * 0.9,
          r: rand() * Math.PI,
          c: rand(),
        })
      }
    }
    // Meadow tufts beyond the map — the foreground band below the
    // village stays textured instead of reading as bare green.
    for (let i = 0; i < 160; i++) {
      const x = -44 + rand() * 88
      const z = -34 + rand() * 74
      if (x + z < -56 || Math.abs(x - z) > 52) continue
      // Outside the map rectangle only.
      if (x > -35 && x < 35 && z > -23 && z < 23) continue
      // Keep the fenced field and its approaches clear.
      if (x > 11 && x < 25 && z > 16 && z < 24) continue
      // The organic river runs past the map edges too — keep its
      // water clear of grass tufts.
      if (z > riverNorth(x) - 0.5 && z < riverSouth(x) + 0.5) continue
      list.push({ x, z, s: 0.7 + rand() * 0.9, r: rand() * Math.PI, c: rand() })
    }
    return list
  }, [terrain])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0, s.z)
      dummy.scale.setScalar(s.s)
      dummy.rotation.y = s.r
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(config.treeCanopy[s.c > 0.5 ? 0 : 1])
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  return (
    <instancedMesh
      ref={fill}
      args={[tuft, undefined, spots.length]}
      castShadow={false}
      receiveShadow={false}
    >
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
  )
}
