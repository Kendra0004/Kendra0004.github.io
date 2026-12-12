import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { getReducedMotion } from '../../state/useReducedMotion'
import { MAT } from './materials'

/**
 * My Home — the single detailed 3D prototype building.
 *
 * Original geometry only: a raised foundation, plaster walls with a
 * timber frame, a deep two-slope roof with ridge and overhangs, a
 * recessed door, shoji windows, a small garden (fence, lantern,
 * stepping stones) and a cherry tree. All materials come from the
 * shared materials module so the mesh count stays small.
 */

/** A box helper that keeps JSX compact and casts/receives shadows. */
export function Box({
  args,
  position,
  rotation,
  material,
  name,
  castShadow = true,
  receiveShadow = true,
}: {
  args: [number, number, number]
  position: [number, number, number]
  rotation?: [number, number, number]
  material: THREE.Material
  /** Mesh name — roof boxes use it so WinterSnow can find them. */
  name?: string
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      material={material}
      name={name}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={args} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* Sub-assemblies                                                      */
/* ------------------------------------------------------------------ */

/** Stone foundation the house sits on — visible ground contact. */
export function BuildingBase({ w, d }: { w: number; d: number }) {
  return (
    <group>
      <Box args={[w + 0.5, 0.5, d + 0.5]} position={[0, 0.25, 0]} material={MAT.stone} />
      <Box args={[w + 0.8, 0.18, d + 0.8]} position={[0, 0.09, 0]} material={MAT.stoneDark} />
    </group>
  )
}

/**
 * Two-slope roof with real depth: slab slopes, deep eaves overhang,
 * ridge beam and fascia boards. Built from rotated boxes so the
 * silhouette reads as a Japanese gable roof from every angle.
 *
 * `detail` adds the close-up architecture (rafter tails, bargeboards,
 * tile courses, ridge end caps) — enabled for the My Home prototype
 * only, so the massing buildings keep their lean silhouette.
 */
export function Roof({
  w,
  d,
  baseY,
  overhang = 0.7,
  roofMat = MAT.roof,
  detail = false,
  snowName,
}: {
  w: number
  d: number
  baseY: number
  overhang?: number
  roofMat?: THREE.Material
  detail?: boolean
  /**
   * Building id used to NAME the roof meshes (`<id>_roof`,
   * `<id>_roofEdge`) so WinterSnow's geometry-aware snow shells find
   * them — the two cottages and every procedural fallback roof get the
   * same snow treatment as the Blender GLB roofs.
   */
  snowName?: string
}) {
  const pitch = 0.52 // radians (~30°)
  const halfD = d / 2 + overhang
  const slopeLen = halfD / Math.cos(pitch)
  const rise = halfD * Math.tan(pitch)
  const y = baseY + rise / 2
  const halfW = w / 2 + overhang
  const slopeName = snowName ? `${snowName}_roof` : undefined
  const ridgeName = snowName ? `${snowName}_roofEdge` : undefined
  // Gable triangle: base d, height rise — built once per roof.
  const gableGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-d / 2, 0)
    shape.lineTo(d / 2, 0)
    shape.lineTo(0, rise)
    shape.closePath()
    return new THREE.ShapeGeometry(shape)
  }, [d, rise])
  // Rafter tail positions along each eave.
  const rafters = useMemo(() => {
    if (!detail) return []
    const list: number[] = []
    for (let x = -halfW + 0.45; x <= halfW - 0.3; x += 0.72) list.push(x)
    return list
  }, [detail, halfW])
  return (
    <group>
      {/* South slope */}
      <Box
        args={[halfW * 2, 0.22, slopeLen]}
        position={[0, y, halfD / 2]}
        rotation={[pitch, 0, 0]}
        material={roofMat}
        name={slopeName}
      />
      {/* North slope */}
      <Box
        args={[halfW * 2, 0.22, slopeLen]}
        position={[0, y, -halfD / 2]}
        rotation={[-pitch, 0, 0]}
        material={roofMat}
        name={slopeName}
      />
      {/* Ridge cap */}
      <Box
        args={[halfW * 2 + 0.15, 0.3, 0.55]}
        position={[0, baseY + rise + 0.08, 0]}
        material={MAT.roofEdge}
        name={ridgeName}
      />
      {/* Fascia along the eaves */}
      <Box
        args={[halfW * 2, 0.3, 0.18]}
        position={[0, baseY + 0.16, halfD - 0.05]}
        material={MAT.timberDark}
      />
      <Box
        args={[halfW * 2, 0.3, 0.18]}
        position={[0, baseY + 0.16, -halfD + 0.05]}
        material={MAT.timberDark}
      />
      {/* Gable end triangles closing the roof volume */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[(side * w) / 2, baseY - 0.12, 0]}
          rotation={[0, Math.PI / 2, 0]}
          material={MAT.plasterWarm}
          castShadow
          receiveShadow
        >
          <primitive object={gableGeo} attach="geometry" />
        </mesh>
      ))}

      {detail ? (
        <group>
          {/* Rafter tails poking out under both eaves */}
          {rafters.map((rx) =>
            [1, -1].map((side) => (
              <Box
                key={`r${side}${rx}`}
                args={[0.14, 0.16, 0.72]}
                position={[rx, baseY + 0.1, side * (d / 2 + 0.25)]}
                material={MAT.timberDark}
              />
            )),
          )}
          {/* Bargeboards following the rake on both gable ends */}
          {[-1, 1].map((sx) =>
            [1, -1].map((sz) => (
              <Box
                key={`b${sx}${sz}`}
                args={[0.12, 0.32, slopeLen + 0.1]}
                position={[sx * (halfW + 0.02), y + 0.1, (sz * halfD) / 2]}
                rotation={[sz * pitch, 0, 0]}
                material={MAT.timberDark}
              />
            )),
          )}
          {/* Tile courses — two subtle ridges across each slope */}
          {[0.38, 0.72].map((f) =>
            [1, -1].map((side) => (
              <Box
                key={`t${side}${f}`}
                args={[halfW * 2 - 0.1, 0.07, 0.16]}
                position={[
                  0,
                  baseY + rise * f + 0.13,
                  side * halfD * (1 - f),
                ]}
                rotation={[side * pitch, 0, 0]}
                material={MAT.roofEdge}
              />
            )),
          )}
          {/* Onigawara — upright end plates capping the ridge */}
          {[-1, 1].map((side) => (
            <Box
              key={`o${side}`}
              args={[0.14, 0.5, 0.46]}
              position={[side * (halfW - 0.05), baseY + rise + 0.28, 0]}
              material={MAT.roofEdge}
            />
          ))}
        </group>
      ) : null}
    </group>
  )
}

/**
 * Engawa — the low wooden veranda flanking the entrance: two deck
 * wings at floor level with support posts, fascia and stone steps.
 * Split around the door so the existing step stays readable.
 */
export function Engawa({ w, d }: { w: number; d: number }) {
  const deckZ = d / 2 + 0.52 // deck centre (wall face → +1.05 out)
  const wingW = w * 0.29
  return (
    <group>
      {[1, -1].map((side) => (
        <group key={side} position={[side * (w / 2 - wingW / 2 - 0.4), 0, 0]}>
          {/* Deck slab — top meets the interior floor (0.5) */}
          <Box
            args={[wingW, 0.16, 1.05]}
            position={[0, 0.42, deckZ]}
            material={MAT.timber}
          />
          {/* Deck boards hint — two thin strips */}
          <Box
            args={[wingW - 0.2, 0.03, 0.06]}
            position={[0, 0.51, deckZ - 0.25]}
            material={MAT.timberDark}
            castShadow={false}
          />
          <Box
            args={[wingW - 0.2, 0.03, 0.06]}
            position={[0, 0.51, deckZ + 0.25]}
            material={MAT.timberDark}
            castShadow={false}
          />
          {/* Front fascia beam */}
          <Box
            args={[wingW, 0.16, 0.14]}
            position={[0, 0.4, deckZ + 0.52]}
            material={MAT.timberDark}
          />
          {/* Support posts */}
          {[-1, 1].map((px) => (
            <Box
              key={px}
              args={[0.14, 0.34, 0.14]}
              position={[(px * (wingW - 0.2)) / 2, 0.17, deckZ + 0.42]}
              material={MAT.timberDark}
            />
          ))}
          {/* Stone step down to the garden */}
          <Box
            args={[wingW * 0.6, 0.2, 0.6]}
            position={[0, 0.1, deckZ + 1.05]}
            material={MAT.stone}
          />
        </group>
      ))}
    </group>
  )
}

/** Shoji window: recessed frame, warm glowing pane, muntin grid. */
function Shoji({ position, w = 1.1, h = 1.2 }: { position: [number, number, number]; w?: number; h?: number }) {
  const barsX = [-0.25, 0.25]
  const barsY = [-0.3, 0, 0.3]
  return (
    <group position={position}>
      {/* Frame */}
      <Box args={[w + 0.18, h + 0.18, 0.12]} position={[0, 0, 0]} material={MAT.timberDark} />
      {/* Pane */}
      <mesh position={[0, 0, 0.04]} material={MAT.glass}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* Muntins */}
      {barsX.map((b) => (
        <Box key={`x${b}`} args={[0.07, h, 0.14]} position={[b * w, 0, 0.05]} material={MAT.timber} />
      ))}
      {barsY.map((b) => (
        <Box key={`y${b}`} args={[w, 0.07, 0.14]} position={[0, b * h, 0.05]} material={MAT.timber} />
      ))}
    </group>
  )
}

/**
 * Front facade: recessed sliding door with step, two shoji windows,
 * exposed timber posts and a lintel beam — the details that make the
 * box read as a lived-in house.
 */
export function BuildingDetails({ w, d }: { w: number; d: number }) {
  const front = d / 2 + 0.01
  return (
    <group>
      {/* Timber posts at the corners + mid-span (front) */}
      {[-1, 0, 1].map((i) => (
        <Box
          key={`p${i}`}
          args={[0.22, 3, 0.22]}
          position={[(i * w) / 2, 2, front]}
          material={MAT.timber}
        />
      ))}
      {/* Back corner posts — the wall reads as timber-framed from
          every angle the orbiting camera can reach */}
      {[-1, 1].map((side) => (
        <Box
          key={`bp${side}`}
          args={[0.22, 3, 0.22]}
          position={[(side * w) / 2, 2, -front]}
          material={MAT.timber}
        />
      ))}
      {/* Lintel beam above the openings */}
      <Box args={[w, 0.26, 0.24]} position={[0, 3.3, front]} material={MAT.timber} />
      {/* Base sill beam */}
      <Box args={[w, 0.2, 0.2]} position={[0, 0.62, front]} material={MAT.timber} />

      {/* Side-wall beams (east + west): lintel and sill lines */}
      {[-1, 1].map((side) => (
        <group key={`sb${side}`}>
          <Box
            args={[0.2, 0.24, d]}
            position={[side * (w / 2 + 0.02), 3.28, 0]}
            material={MAT.timber}
          />
          <Box
            args={[0.18, 0.18, d]}
            position={[side * (w / 2 + 0.01), 0.62, 0]}
            material={MAT.timber}
          />
        </group>
      ))}

      {/* Sliding door — recessed, dark interior hint, warm panel */}
      <group position={[0, 1.7, front - 0.12]}>
        <Box args={[1.7, 2.3, 0.1]} position={[0, 0, 0]} material={MAT.timberDark} />
        <mesh position={[0.42, 0, 0.06]} material={MAT.door}>
          <planeGeometry args={[0.78, 2.1]} />
        </mesh>
        <mesh position={[-0.42, 0, 0.06]} material={MAT.plasterWarm}>
          <planeGeometry args={[0.78, 2.1]} />
        </mesh>
        {/* Door step */}
        <Box args={[2.1, 0.18, 0.6]} position={[0, -1.2, 0.3]} material={MAT.stone} />
      </group>

      {/* Shoji windows flanking the door */}
      <Shoji position={[-w / 2 + 1.35, 2, front + 0.02]} />
      <Shoji position={[w / 2 - 1.35, 2, front + 0.02]} />

      {/* Side wall windows (east face — the face the camera sees) */}
      <group position={[w / 2 + 0.01, 2, -0.6]} rotation={[0, Math.PI / 2, 0]}>
        <Shoji position={[0, 0, 0]} w={1.3} h={1.0} />
      </group>
      <group position={[w / 2 + 0.01, 2.1, 1.25]} rotation={[0, Math.PI / 2, 0]}>
        <Shoji position={[0, 0, 0]} w={0.9} h={0.85} />
      </group>

      {/* Foundation scatter — ground contact reads as settled stone */}
      {[
        [-w / 2 - 0.35, 0.14, d / 2 + 0.75],
        [w / 2 + 0.4, 0.12, d / 2 + 0.55],
        [w / 2 + 0.55, 0.15, -d / 2 - 0.35],
      ].map(([x, y, z], i) => (
        <mesh key={`fs${i}`} position={[x, y, z]} rotation={[i, i * 1.7, 0]} castShadow>
          <icosahedronGeometry args={[0.24 + i * 0.05, 0]} />
          <meshStandardMaterial color={i % 2 ? '#9b958c' : '#8d8880'} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Garden                                                              */
/* ------------------------------------------------------------------ */

/** Low wooden fence with posts + two rails, wrapping the garden. */
export function GardenFence({
  points,
}: {
  /** polyline of world-space corners on the ground */
  points: [number, number][]
}) {
  const segments = useMemo(() => {
    const segs: { a: [number, number]; b: [number, number] }[] = []
    for (let i = 0; i < points.length - 1; i++) segs.push({ a: points[i], b: points[i + 1] })
    return segs
  }, [points])
  return (
    <group>
      {segments.map((s, i) => {
        const dx = s.b[0] - s.a[0]
        const dz = s.b[1] - s.a[1]
        const len = Math.hypot(dx, dz)
        const mid: [number, number, number] = [(s.a[0] + s.b[0]) / 2, 0, (s.a[1] + s.b[1]) / 2]
        const rot: [number, number, number] = [0, Math.atan2(dx, dz), 0]
        const posts = Math.max(2, Math.round(len / 1.4))
        return (
          <group key={i}>
            <Box args={[0.1, 0.14, len]} position={[mid[0], 0.75, mid[2]]} rotation={rot} material={MAT.timber} />
            <Box args={[0.1, 0.14, len]} position={[mid[0], 0.38, mid[2]]} rotation={rot} material={MAT.timber} />
            {Array.from({ length: posts }, (_, p) => {
              const t = p / (posts - 1)
              return (
                <Box
                  key={p}
                  args={[0.16, 0.95, 0.16]}
                  position={[s.a[0] + dx * t, 0.475, s.a[1] + dz * t]}
                  material={MAT.timberDark}
                />
              )
            })}
          </group>
        )
      })}
    </group>
  )
}

/** Stone lantern + stepping stones + a small planted bed. */
export function GardenDetails() {
  const flowers = useMemo(() => {
    const list: { x: number; z: number; c: string }[] = []
    let seed = 99
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 26; i++) {
      list.push({
        x: -3.6 + rand() * 2.2,
        z: 2.4 + rand() * 2.4,
        c: rand() > 0.5 ? '#f7b6c9' : '#f6e27a',
      })
    }
    return list
  }, [])
  return (
    <group>
      {/* Stone lantern */}
      <group position={[-4.6, 0, 3.4]}>
        <Box args={[0.55, 0.3, 0.55]} position={[0, 0.15, 0]} material={MAT.stone} />
        <Box args={[0.22, 0.9, 0.22]} position={[0, 0.72, 0]} material={MAT.stoneDark} />
        <Box args={[0.62, 0.5, 0.62]} position={[0, 1.35, 0]} material={MAT.stone} />
        <mesh position={[0, 1.35, 0.32]} material={MAT.lantern}>
          <planeGeometry args={[0.34, 0.3]} />
        </mesh>
        <mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]} material={MAT.roofEdge}>
          <coneGeometry args={[0.55, 0.35, 4]} />
        </mesh>
      </group>

      {/* Stepping stones from the path to the door */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          position={[0.15 * (i % 2 === 0 ? 1 : -1), 0.06, 3.2 + i * 0.45]}
          rotation={[-Math.PI / 2, 0, i * 1.1]}
          material={i % 2 ? MAT.stone : MAT.stoneDark}
          receiveShadow
        >
          <circleGeometry args={[0.42, 7]} />
        </mesh>
      ))}

      {/* Flower bed */}
      <group>
        {flowers.map((f, i) => (
          <mesh key={i} position={[f.x, 0.22, f.z]} castShadow>
            <sphereGeometry args={[0.13, 6, 5]} />
            <meshStandardMaterial color={f.c} roughness={1} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Cherry blossom tree                                                 */
/* ------------------------------------------------------------------ */

/**
 * Cherry tree: a tapered trunk with two forked branches and a canopy
 * of clustered blossom blobs (slightly irregular placement, two pink
 * tones). Petals fall from the canopy via the shared particle system
 * in animation.ts — here we only build the static form.
 */
export function CherryBlossomTree({ position = [0, 0, 0] as [number, number, number] }) {
  const swayRef = useRef<THREE.Group>(null)
  const reduced = getReducedMotion()
  useFrame((state) => {
    if (reduced || !swayRef.current) return
    const t = state.clock.elapsedTime
    swayRef.current.rotation.z = Math.sin(t * 0.6) * 0.012
    swayRef.current.rotation.x = Math.cos(t * 0.45) * 0.01
  })
  const canopy = useMemo(() => {
    const list: { p: [number, number, number]; s: number; c: string }[] = []
    let seed = 4242
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 11; i++) {
      const a = rand() * Math.PI * 2
      const r = rand() * 1.9
      list.push({
        p: [Math.cos(a) * r, 4.6 + rand() * 1.6 - r * 0.35, Math.sin(a) * r],
        s: 0.9 + rand() * 0.9,
        c: rand() > 0.4 ? '#f8c6d4' : '#f3aec6',
      })
    }
    return list
  }, [])

  return (
    <group ref={swayRef} position={position}>
      {/* Trunk */}
      <mesh position={[0, 1.5, 0]} castShadow material={MAT.timberDark}>
        <cylinderGeometry args={[0.32, 0.5, 3, 7]} />
      </mesh>
      {/* Branches */}
      <mesh position={[0.7, 3.2, 0.1]} rotation={[0, 0, -0.85]} castShadow material={MAT.timberDark}>
        <cylinderGeometry args={[0.13, 0.2, 1.9, 6]} />
      </mesh>
      <mesh position={[-0.6, 3.4, -0.2]} rotation={[0.3, 0, 0.75]} castShadow material={MAT.timberDark}>
        <cylinderGeometry args={[0.11, 0.18, 1.7, 6]} />
      </mesh>
      {/* Canopy */}
      {canopy.map((b, i) => (
        <mesh key={i} position={b.p} scale={b.s} castShadow>
          <sphereGeometry args={[1.05, 8, 6]} />
          <meshStandardMaterial color={b.c} roughness={1} flatShading />
        </mesh>
      ))}
      {/* Root flare */}
      <mesh position={[0, 0.18, 0]} castShadow material={MAT.timberDark}>
        <coneGeometry args={[0.7, 0.5, 7]} />
      </mesh>
    </group>
  )
}
