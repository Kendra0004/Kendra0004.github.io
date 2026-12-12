import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useSeasonConfig } from '../season/seasonHooks'

/**
 * The horizon band beyond the meadow's far edge (the meadow ends on a
 * line of constant x + z, which the isometric camera projects as a
 * horizontal line on screen).
 *
 * Phase 4: THREE distinct mountain layers with real peak silhouettes
 * replace the old flat strips. Each ridge is an extruded shape whose
 * top edge is a seeded set of smooth bumps (rolling base + peaks), so
 * the horizon reads as stacked mountain ranges instead of one flat
 * band:
 *
 *   - near ridge  (x + z = −63, deepest tone, tallest silhouette),
 *   - mid ridge   (x + z = −67, mid tone),
 *   - far ridge   (x + z = −71, palest tone, widest).
 *
 * The layers overlap in depth by ~0.2 units (ridge extrusion reaches
 * forward4.24), so no sky slit can show between them, and every base
 * sinks to y = −8 so the meadow edge and the next ridge always occlude
 * the bottom — no floating terrain edge at any camera angle. A
 * tree-line of instanced conifers wraps the map's north and west sides
 * on the meadow itself.
 *
 * Everything is original procedural geometry, unlit (meshBasicMaterial)
 * so the palette stays flat and stylised, and the ridge tones follow
 * the active season config (blended on transition).
 */

/** Ridge running along a line of constant (x + z). */
function ridgeGeometry(width: number, height: number, seed: number, segments = 110) {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, -8)

  // Seeded peak set: rolling base + smooth bumps → mountain silhouette.
  let s = seed
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const peaks: { c: number; w: number; h: number }[] = []
  const count = 7 + Math.floor(rand() * 4)
  for (let i = 0; i < count; i++) {
    peaks.push({
      c: -width / 2 + ((i + 0.2 + rand() * 0.6) / count) * width,
      w: width * (0.045 + rand() * 0.065),
      h: 0.45 + rand() * 0.55,
    })
  }

  for (let i = 0; i <= segments; i++) {
    const x = -width / 2 + (i / segments) * width
    let p = 0.16 // rolling base between peaks
    for (const pk of peaks) {
      const d = Math.abs(x - pk.c) / pk.w
      if (d < 1) {
        // Smoothstep bump: rounded crest, soft skirts.
        const bump = pk.h * (1 - d * d * (3 - 2 * d))
        if (bump > p) p = bump
      }
    }
    shape.lineTo(x, Math.max(0.55, height * p))
  }
  shape.lineTo(width / 2, -8)
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: false })
}

/** Place a ridge centred on the world line x + z = line. */
function ridgePosition(line: number): [number, number, number] {
  return [line / 2, 0, line / 2]
}

export function Horizon({ night }: { night: boolean }) {
  const config = useSeasonConfig(night)
  // Layer depths: bases overlap the meadow / each other so no gap can
  // open; heights are tuned so peaks stay inside the sky band at the
  // default framing on desktop and leave sky above on mobile.
  const near = useMemo(() => ridgeGeometry(220, 4.2, 1.7), [])
  const mid = useMemo(() => ridgeGeometry(250, 5.4, 4.1), [])
  const far = useMemo(() => ridgeGeometry(280, 5.6, 9.3), [])

  const cone = useMemo(() => {
    const geo = new THREE.ConeGeometry(1.1, 4.5, 6)
    geo.translate(0, 2.25, 0)
    return geo
  }, [])

  /* Tree-line: wraps the map's north (z < −25) and west (x < −37)
     edges on the meadow, staying clear of the map tiles themselves
     and of the x + z = −60 meadow boundary. */
  const forestSpots = useMemo(() => {
    const spots: { x: number; z: number; s: number }[] = []
    let seed = 7
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 90; i++) {
      const north = rand() < 0.6
      const x = north ? -34 + rand() * 78 : -50 + rand() * 14
      const z = north ? -36 + rand() * 11 : -24 + rand() * 48
      // Must sit on the meadow (x + z ≥ −58) and off the map tiles.
      if (x + z < -58) continue
      if (x > -36 && x < 36 && z > -24 && z < 24) continue
      spots.push({ x, z, s: 0.7 + rand() * 1.1 })
    }
    return spots
  }, [])

  const forestRef = useRef<THREE.InstancedMesh>(null)
  const setForest = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh || forestRef.current === mesh) return
    const dummy = new THREE.Object3D()
    forestSpots.forEach((spot, i) => {
      dummy.position.set(spot.x, 0, spot.z)
      dummy.scale.setScalar(spot.s)
      dummy.rotation.y = i * 1.7
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    forestRef.current = mesh
  }

  return (
    <group>
      {/* Farthest ridge — palest layer, peeking above the mid ridge */}
      <mesh
        geometry={far}
        position={ridgePosition(-71)}
        rotation-y={Math.PI / 4}
        renderOrder={-4}
      >
        <meshBasicMaterial color={config.ridgeFar} />
      </mesh>
      {/* Mid ridge */}
      <mesh
        geometry={mid}
        position={ridgePosition(-67)}
        rotation-y={Math.PI / 4}
        renderOrder={-3}
      >
        <meshBasicMaterial color={config.ridgeMid} />
      </mesh>
      {/* Nearest ridge — the deepest silhouette against the meadow */}
      <mesh
        geometry={near}
        position={ridgePosition(-63)}
        rotation-y={Math.PI / 4}
        renderOrder={-2}
      >
        <meshBasicMaterial color={config.ridgeNear} />
      </mesh>
      {/* Tree-line between the village and the hills */}
      <instancedMesh ref={setForest} args={[cone, undefined, forestSpots.length]}>
        <meshBasicMaterial color={config.forest} />
      </instancedMesh>
    </group>
  )
}
