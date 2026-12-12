import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MAP_HEIGHT, MAP_WIDTH, parseTerrain } from '../world/mapData'
import { riverBankSpots } from '../world/river'
import { BRIDGE } from '../world/bridge'
import { GardenFence } from '../buildings/BuildingDetails'
import { MAT } from '../buildings/materials'
import { useSeasonConfig } from '../season/seasonHooks'

/**
 * Restrained countryside dressing: the details that make the meadow
 * read as a continuous landscape instead of a flat platform —
 *
 *  - soft colour patches + gentle mounds for natural ground variation,
 *  - foreground trees and shrubs filling the south/west/east meadow,
 *  - riverbank reeds and pebbles derived from the actual water tiles,
 *  - bridge railings on the map's bridge crossing,
 *  - one small fenced field with crop rows (Japanese countryside),
 *  - flower dots on the map's flower tiles.
 *
 * Everything is deterministic (seeded), instanced where possible, and
 * placed strictly OUTSIDE the map rectangle (except the field, which
 * sits on known grass tiles) so it never collides with paths, the
 * river, buildings or hotspot framing.
 */

/** Seeded mulberry32 — matches Terrain's deterministic scatter. */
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

/** On-meadow, inside the camera's usable band, clear of the map. */
function onMeadow(x: number, z: number): boolean {
  if (x + z < -56) return false // near the horizon edge
  if (Math.abs(x - z) > 58) return false // side edges of the frame
  if (z > 46 || z < -44) return false
  const inMap = x > -36 && x < 36 && z > -24 && z < 24
  return !inMap
}

/* ------------------------------------------------------------------ */
/* Ground variation                                                    */
/* ------------------------------------------------------------------ */

/** Soft tonal patches so the meadow never reads as one flat colour. */
function MeadowPatches() {
  const config = useSeasonConfig()
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => {
    const rand = mulberry32(555)
    const list: { x: number; z: number; s: number; c: string }[] = []
    // Seasonal tones: four shades around the current grass colour.
    const base = new THREE.Color(config.grass)
    const tones = [0.94, 1.06, 0.97, 1.03].map((m) => {
      const c = base.clone().multiplyScalar(m)
      return `#${c.getHexString()}`
    })
    let guard = 0
    while (list.length < 14 && guard++ < 400) {
      const x = -50 + rand() * 100
      const z = -40 + rand() * 84
      if (!onMeadow(x, z)) continue
      list.push({ x, z, s: 5 + rand() * 9, c: tones[list.length % tones.length] })
    }
    return list
  }, [config.grass])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || meshRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0.01, s.z)
      dummy.rotation.x = -Math.PI / 2
      dummy.scale.set(s.s, s.s, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(s.c)
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    meshRef.current = mesh
  }

  return (
    <instancedMesh key={config.grass} ref={fill} args={[undefined, undefined, spots.length]} receiveShadow>
      <circleGeometry args={[1, 24]} />
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
  )
}

/** Gentle rolling mounds on the outer meadow — soft elevation only. */
function Mounds() {
  const config = useSeasonConfig()
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => {
    const rand = mulberry32(777)
    const fixed: [number, number, number][] = [
      [-14, 30, 8],
      [4, 34, 7],
      [17, 27, 6],
      [-44, 4, 7],
      [39, -8, 6],
      [-8, -34, 8],
      [30, -30, 7],
    ]
    return fixed.map(([x, z, r]) => ({ x, z, r: r * (0.9 + rand() * 0.25) }))
  }, [])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || meshRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((s, i) => {
      // Centre sits just below ground so only a soft cap shows.
      dummy.position.set(s.x, -s.r * 0.09, s.z)
      dummy.rotation.y = i * 1.3
      dummy.scale.set(s.r, s.r * 0.24, s.r)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(config.grass)
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    meshRef.current = mesh
  }

  return (
    <instancedMesh key={config.grass} ref={fill} args={[undefined, undefined, spots.length]} castShadow receiveShadow>
      <sphereGeometry args={[1, 16, 10]} />
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ */
/* Vegetation                                                          */
/* ------------------------------------------------------------------ */

interface TreeSpot {
  x: number
  z: number
  s: number
}

function treeSpots(seed: number, count: number, parity: 0 | 1): TreeSpot[] {
  const rand = mulberry32(seed)
  const fixed: [number, number][] = [
    // South foreground — fills the empty band below the village.
    [-26, 30],
    [-18, 36],
    [-4, 38],
    [10, 33],
    [22, 30],
    // West meadow strip.
    [-44, -4],
    [-42, 3],
    [-39, 8],
    // East meadow strip.
    [40, -6],
    [42, 5],
    [39, 13],
    // Far side, behind the village (visible left/right of the map).
    [-46, -14],
    [44, -16],
  ]
  const list: TreeSpot[] = []
  // Round trees take even slots, pines odd — never the same spot.
  fixed.forEach(([x, z], i) => {
    if (i % 2 !== parity) return
    if (!onMeadow(x, z)) return
    list.push({ x, z, s: 0.85 + rand() * 0.5 })
  })
  while (list.length < count) {
    const x = -48 + rand() * 96
    const z = -38 + rand() * 78
    if (!onMeadow(x, z)) continue
    list.push({ x, z, s: 0.7 + rand() * 0.6 })
  }
  return list
}

/** Trunk + blob canopy (round tree) and cone (pine) — instanced. */
function Trees() {
  const spots = useMemo(() => treeSpots(101, 16, 0), [])
  const pines = useMemo(() => treeSpots(202, 8, 1).map((t) => ({ ...t, s: t.s * 1.15 })), [])

  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyRef = useRef<THREE.InstancedMesh>(null)
  const pineRef = useRef<THREE.InstancedMesh>(null)
  const pineTrunkRef = useRef<THREE.InstancedMesh>(null)
  const config = useSeasonConfig()

  const fillTrunks = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || trunkRef.current === mesh) return
    const dummy = new THREE.Object3D()
    spots.forEach((t, i) => {
      dummy.position.set(t.x, 1.4 * t.s, t.z)
      dummy.scale.set(t.s, t.s, t.s)
      dummy.rotation.y = i
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    trunkRef.current = mesh
  }
  const fillCanopy = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || canopyRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((t, i) => {
      dummy.position.set(t.x, (3.4 + (i % 3) * 0.3) * t.s, t.z)
      dummy.scale.set(
        t.s * 1.6 * config.canopyScale,
        t.s * 1.25 * config.canopyScale,
        t.s * 1.6 * config.canopyScale,
      )
      dummy.rotation.y = i * 2.1
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(config.treeCanopy[i % 2])
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    canopyRef.current = mesh
  }
  const fillPineTrunks = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || pineTrunkRef.current === mesh) return
    const dummy = new THREE.Object3D()
    pines.forEach((t, i) => {
      dummy.position.set(t.x, 1.1 * t.s, t.z)
      dummy.scale.set(t.s, t.s, t.s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    pineTrunkRef.current = mesh
  }
  const fillPines = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || pineRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    pines.forEach((t, i) => {
      dummy.position.set(t.x, 4.4 * t.s, t.z)
      dummy.scale.set(t.s * 1.5, t.s * 2.4, t.s * 1.5)
      dummy.rotation.y = i
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(config.pineCanopy)
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    pineRef.current = mesh
  }

  // Remount the colour-tinted instance meshes when the blended
  // season colours change so the refills pick up the new colours.
  const canopyKey = config.treeCanopy.join('|') + '|' + config.canopyScale
  const pineKey = config.pineCanopy

  return (
    <group>
      <instancedMesh ref={fillTrunks} args={[undefined, undefined, spots.length]} castShadow>
        <cylinderGeometry args={[0.22, 0.34, 2.8, 6]} />
        <meshStandardMaterial color="#5d4130" roughness={1} />
      </instancedMesh>
      <instancedMesh key={canopyKey} ref={fillCanopy} args={[undefined, undefined, spots.length]} castShadow>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
      <instancedMesh ref={fillPineTrunks} args={[undefined, undefined, pines.length]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 2.2, 6]} />
        <meshStandardMaterial color="#5d4130" roughness={1} />
      </instancedMesh>
      <instancedMesh key={pineKey} ref={fillPines} args={[undefined, undefined, pines.length]} castShadow>
        <coneGeometry args={[1, 2, 7]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
    </group>
  )
}

/** Low shrubs clustered near trees and the foreground. */
function Shrubs() {
  const config = useSeasonConfig()
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => {
    const rand = mulberry32(303)
    const list: { x: number; z: number; s: number }[] = []
    const anchors: [number, number][] = [
      [-26, 30],
      [-18, 36],
      [10, 33],
      [-42, 3],
      [42, 5],
      [-44, -4],
      [22, 30],
      [-8, 38],
    ]
    for (const [ax, az] of anchors) {
      for (let i = 0; i < 2; i++) {
        const x = ax + (rand() - 0.5) * 6
        const z = az + (rand() - 0.5) * 6
        if (!onMeadow(x, z)) continue
        list.push({ x, z, s: 0.5 + rand() * 0.7 })
      }
    }
    return list
  }, [])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || meshRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0.28 * s.s, s.z)
      dummy.scale.set(s.s, s.s * 0.7, s.s)
      dummy.rotation.y = i * 1.9
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(i % 2 ? config.treeCanopy[0] : config.treeCanopy[1])
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    meshRef.current = mesh
  }

  return (
    <instancedMesh key={config.treeCanopy.join('|')} ref={fill} args={[undefined, undefined, spots.length]} castShadow>
      <icosahedronGeometry args={[0.6, 0]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ */
/* Riverbank + rocks                                                    */
/* ------------------------------------------------------------------ */

interface EdgeSpot {
  x: number
  z: number
}

/** Midpoints where water meets land — reeds and pebbles hug the bank. */
function waterEdges(): EdgeSpot[] {
  // Follows the REAL organic bank curve from world/river.ts (the old
  // tile-mask scan followed the rectangular water quads).
  return riverBankSpots()
}

function Riverbank() {
  const config = useSeasonConfig()
  const edges = useMemo(() => waterEdges(), [])

  const reedRef = useRef<THREE.InstancedMesh>(null)
  const fillReeds = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || reedRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    edges.forEach((e, i) => {
      // riverBankSpots() already returns WORLD coordinates.
      dummy.position.set(e.x, 0.24, e.z)
      dummy.scale.set(1, 0.7 + (i % 5) * 0.14, 1)
      dummy.rotation.y = i * 2.3
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(config.snow ? (i % 3 ? '#a89a72' : '#b3a582') : i % 3 ? '#5f9450' : '#6fa45c')
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    reedRef.current = mesh
  }

  const rockRef = useRef<THREE.InstancedMesh>(null)
  const rockSpots = useMemo(() => edges.filter((_, i) => i % 3 === 0), [edges])
  const fillRocks = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || rockRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    rockSpots.forEach((e, i) => {
      dummy.position.set(e.x, 0.1, e.z)
      dummy.scale.set(0.5 + (i % 4) * 0.16, 0.36, 0.5 + (i % 3) * 0.14)
      dummy.rotation.set(i * 0.7, i * 1.1, i * 0.4)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(i % 2 ? '#a8a29a' : '#96908a')
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    rockRef.current = mesh
  }

  return (
    <group>
      <instancedMesh key={String(config.snow)} ref={fillReeds} args={[undefined, undefined, edges.length]} castShadow>
        <coneGeometry args={[0.12, 0.7, 5]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
      <instancedMesh ref={fillRocks} args={[undefined, undefined, rockSpots.length]}>
        <icosahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
    </group>
  )
}

/** Scattered boulders on the open meadow (south + horizon band). */
function Boulders() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => {
    const rand = mulberry32(909)
    const list: { x: number; z: number; s: number }[] = []
    let guard = 0
    while (list.length < 16 && guard++ < 300) {
      const x = -46 + rand() * 92
      const z = -34 + rand() * 74
      if (!onMeadow(x, z)) continue
      if (x > 10 && x < 26 && z > 15 && z < 25) continue // keep the field clear
      list.push({ x, z, s: 0.6 + rand() * 1.1 })
    }
    return list
  }, [])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || meshRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0.16 * s.s, s.z)
      dummy.scale.set(s.s, s.s * 0.6, s.s * 0.85)
      dummy.rotation.set(i * 0.6, i * 1.4, i * 0.3)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(i % 2 ? '#a29c94' : '#8f8a83')
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    meshRef.current = mesh
  }

  return (
    <instancedMesh ref={fill} args={[undefined, undefined, spots.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[0.5, 0]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ */
/* Structures                                                           */
/* ------------------------------------------------------------------ */

/**
 * Railings on the map's bridge (tiles tx33–37, ty36–39).
 *
 * The river flows east–west and the path crosses north–south, so the
 * rails run along the deck's EAST/WEST edges (constant x, spanning
 * z 12…16) — perpendicular to the flow, open at both path entrances.
 * See `world/bridge.ts` for the derivation.
 */
function BridgeRails() {
  const { railX, z0, z1, deckY } = BRIDGE
  const len = z1 - z0 // crossing depth (4 units, north → south)
  return (
    <group>
      {railX.map((x) => (
        <group key={x}>
          {/* Hand rail — runs north–south with the crossing. */}
          <mesh position={[x, deckY + 0.62, z0 + len / 2]} material={MAT.timber} castShadow>
            <boxGeometry args={[0.12, 0.1, len]} />
          </mesh>
          <mesh position={[x, deckY + 0.36, z0 + len / 2]} material={MAT.timber} castShadow>
            <boxGeometry args={[0.1, 0.08, len]} />
          </mesh>
          {/* Posts */}
          {[0, 0.5, 1].map((t) => (
            <mesh
              key={t}
              position={[x, deckY + 0.31, z0 + len * t]}
              material={MAT.timberDark}
              castShadow
            >
              <boxGeometry args={[0.14, 0.62, 0.14]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/**
 * One small fenced field with crop rows on the south-east grass
 * (map tiles tx48–60 / ty41–47 — verified path-free).
 */
function FieldEnclosure() {
  const config = useSeasonConfig()
  const rows = [17.9, 19.1, 20.3, 21.5, 22.7]
  return (
    <group>
      <GardenFence
        points={[
          [12, 17],
          [24, 17],
          [24, 23],
          [12, 23],
          [12, 17],
        ]}
      />
      {rows.map((z, i) => (
        <mesh key={z} position={[18, 0.045, z]} receiveShadow>
          <boxGeometry args={[10.4, 0.07, 0.72]} />
          <meshStandardMaterial
            color={
              config.snow
                ? i % 2
                  ? '#9a8a6a'
                  : '#a59573'
                : i % 2
                  ? '#7fb86d'
                  : '#8ac277'
            }
            roughness={1}
          />
        </mesh>
      ))}
      {/* Straw scarecrow-ish marker post at the field corner */}
      <mesh position={[12.6, 0.7, 17.6]} material={MAT.timberDark} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 1.4, 6]} />
      </mesh>
    </group>
  )
}

/** Tiny flower dots on the map's ',' tiles. */
function FlowerDots() {
  const config = useSeasonConfig()
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => {
    const terrain = parseTerrain()
    const rand = mulberry32(606)
    const list: { x: number; z: number; c: string }[] = []
    for (let ty = 0; ty < MAP_HEIGHT; ty++) {
      for (let tx = 0; tx < MAP_WIDTH; tx++) {
        if (terrain[ty * MAP_WIDTH + tx] !== 'flowers') continue
        for (let i = 0; i < 4; i++) {
          list.push({
            x: tx + 0.2 + rand() * 0.6 - 36,
            z: ty + 0.2 + rand() * 0.6 - 24,
            c: rand() > 0.45 ? '#f2a9c1' : '#f6e27a',
          })
        }
      }
    }
    return list
  }, [])

  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || meshRef.current === mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0.1, s.z)
      dummy.scale.setScalar(0.9 + (i % 3) * 0.2)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(i % 2 ? config.flowerA : config.flowerB)
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    meshRef.current = mesh
  }

  return (
    <instancedMesh key={config.flowerA + '|' + config.flowerB} ref={fill} args={[undefined, undefined, spots.length]}>
      <sphereGeometry args={[0.11, 6, 5]} />
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
  )
}

/** All countryside dressing, mounted once by VillageScene. */
export function Scenery() {
  return (
    <group>
      <MeadowPatches />
      <Mounds />
      <Trees />
      <Shrubs />
      <Riverbank />
      <Boulders />
      <BridgeRails />
      <FieldEnclosure />
      <FlowerDots />
    </group>
  )
}
