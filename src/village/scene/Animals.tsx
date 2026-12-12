import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useReducedMotion } from '../../state/useReducedMotion'
import { useSeason } from '../season/seasonHooks'
import {
  BIRD_CIRCLES,
  BIRD_PERCHES,
  CAT_SPOT,
  RABBIT_SPOTS,
  SEASONAL_BIRDS,
} from './villagerRoutes'

/**
 * Village animals (Phase 4): two rabbits, one cat and a seasonal
 * flock of birds (2 winter / 4 autumn / 6 spring / 8 summer, each
 * scaled 1.4× for visibility) —
 * all decorative, all subtle, none blocking an entrance, path or
 * hotspot (spots are grass tiles outside every building footprint,
 * verified in villagerRoutes.test.ts).
 *
 *  - rabbits sit, twitch, and occasionally hop a short arc,
 *  - the cat sits by the cottage under the cherry tree, tail swaying,
 *  - the birds circle high above the roofs.
 *
 * Shared geometry/materials, delta-time motion capped for hidden
 * tabs, zero per-frame allocation, frozen under reduced motion.
 */

/* Shared geometry + materials (module scope = one copy total). */
const rabbitBodyGeo = new THREE.SphereGeometry(0.17, 10, 8)
const rabbitHeadGeo = new THREE.SphereGeometry(0.1, 8, 6)
const rabbitEarGeo = new THREE.ConeGeometry(0.035, 0.16, 6)
const catBodyGeo = new THREE.CapsuleGeometry(0.14, 0.3, 4, 8)
const catHeadGeo = new THREE.SphereGeometry(0.12, 10, 8)
const catTailGeo = new THREE.CapsuleGeometry(0.035, 0.3, 3, 6)
const wingGeo = new THREE.PlaneGeometry(0.34, 0.16)

const rabbitMat = new THREE.MeshStandardMaterial({ color: '#b79b7e', roughness: 1 })
const rabbitWhiteMat = new THREE.MeshStandardMaterial({ color: '#e8ddd0', roughness: 1 })
const catMat = new THREE.MeshStandardMaterial({ color: '#4d4a47', roughness: 0.95 })
const birdMat = new THREE.MeshStandardMaterial({
  color: '#5a5148',
  roughness: 1,
  side: THREE.DoubleSide,
})

/** Per-rabbit wander state (fixed seed — deterministic schedule). */
interface RabbitState {
  x: number
  z: number
  dir: number
  mode: 'sit' | 'hop'
  t: number
  until: number
  hops: number
}

function makeRabbits(): RabbitState[] {
  let seed = 991
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return RABBIT_SPOTS.map(([x, z]) => ({
    x,
    z,
    dir: rand() * Math.PI * 2,
    mode: 'sit',
    t: 0,
    until: 1500 + rand() * 3000,
    hops: 0,
  }))
}

export function Animals({ night }: { night: boolean }) {
  const reduced = useReducedMotion()
  const { target: season } = useSeason()
  // Winter keeps exactly the two circle birds. Spring/Summer add
  // gentle between-tree arcs plus two perch groups; Autumn adds
  // two distant arcs.
  // Festival night hides the birds.
  const birdList =
    night
      ? []
      : season === 'winter'
        ? BIRD_CIRCLES
        : season === 'spring' || season === 'summer'
          ? [...SEASONAL_BIRDS[season], ...BIRD_PERCHES]
          : SEASONAL_BIRDS[season]
  const rabbitsRef = useRef<RabbitState[]>([])
  const rabbitRefs = useRef<(THREE.Group | null)[]>([])
  const catRef = useRef<THREE.Group>(null)
  const catTailRef = useRef<THREE.Mesh>(null)
  const birdRefs = useRef<(THREE.Group | null)[]>([])
  const wingRefs = useRef<(THREE.Mesh | null)[]>([])

  /* Mutable wander state — built once, touched only in the frame. */
  useEffect(() => {
    rabbitsRef.current = makeRabbits()
  }, [])

  useFrame((state, delta) => {
    const rabbits = rabbitsRef.current
    const dt = Math.min(delta, 0.1)
    const t = state.clock.elapsedTime

    /* Rabbits: sit → short hop (small arc) → sit elsewhere nearby. */
    if (!reduced && rabbits.length > 0) {
      for (let i = 0; i < rabbits.length; i++) {
        const r = rabbits[i]
        const group = rabbitRefs.current[i]
        if (!group) continue
        r.t += dt * 1000
        if (r.mode === 'sit') {
          group.position.set(r.x, 0, r.z)
          group.rotation.y = r.dir
          if (r.t >= r.until) {
            r.mode = 'hop'
            r.t = 0
            r.hops = 1 + Math.floor((i + t) % 2) // 1–2 hops
            r.dir += (Math.sin(t * 3.1 + i) * Math.PI) / 2
          }
        } else {
          // 0.32 s arc per hop, 0.55 units forward, slight turn between.
          const hopT = 0.32
          const p = Math.min(1, r.t / (hopT * 1000))
          const arc = Math.sin(Math.PI * p) * 0.26
          r.x += Math.cos(r.dir) * (0.55 * dt) / hopT
          r.z += Math.sin(r.dir) * (0.55 * dt) / hopT
          group.position.set(r.x, arc, r.z)
          group.rotation.y = r.dir
          if (p >= 1) {
            r.hops -= 1
            r.t = 0
            if (r.hops <= 0) {
              r.mode = 'sit'
              r.until = 2600 + ((t * 977 + i * 1319) % 3400)
              // Drift back toward the home spot so they never wander
              // off their patch of grass.
              const home = RABBIT_SPOTS[i] ?? RABBIT_SPOTS[0]
              r.dir = Math.atan2(home[1] - r.z, home[0] - r.x)
            } else {
              r.dir += 0.9
            }
          }
        }
      }
    }

    /* Cat: seated, tail swaying; occasionally shifts its gaze. */
    const cat = catRef.current
    if (cat && !reduced) {
      cat.position.set(CAT_SPOT[0], 0, CAT_SPOT[1])
      cat.rotation.y = Math.PI * 0.15 + Math.sin(t * 0.23) * 0.35
      const tail = catTailRef.current
      if (tail) tail.rotation.x = -0.6 + Math.sin(t * 1.4) * 0.28
    }

    /* Birds: slow circles above the roofs (seasonal population),
       wings flapping gently. */
    if (!reduced) {
      for (let i = 0; i < birdList.length; i++) {
        const c = birdList[i]
        const group = birdRefs.current[i]
        if (!group) continue
        const a = c.phase + t * c.speed
        group.position.set(c.cx + Math.cos(a) * c.radius, c.y + Math.sin(t * 0.5 + i) * 0.3, c.cz + Math.sin(a) * c.radius)
        group.rotation.y = -a + (c.speed > 0 ? 0 : Math.PI)
        const wing = wingRefs.current[i * 2]
        const wing2 = wingRefs.current[i * 2 + 1]
        const flap = Math.sin(t * 7 + i) * 0.5
        if (wing) wing.rotation.z = flap
        if (wing2) wing2.rotation.z = -flap
      }
    }
  })

  return (
    <group>
      {/* Rabbits (static home spots; wander state lives in the ref) */}
      {RABBIT_SPOTS.map(([x, z], i) => (
        <group
          key={`rabbit-${i}`}
          ref={(el) => {
            rabbitRefs.current[i] = el
          }}
          position={[x, 0, z]}
        >
          <mesh geometry={rabbitBodyGeo} material={rabbitMat} position={[0, 0.17, 0]} castShadow />
          <mesh geometry={rabbitHeadGeo} material={rabbitWhiteMat} position={[0, 0.3, 0.12]} castShadow />
          <mesh geometry={rabbitEarGeo} material={rabbitMat} position={[-0.05, 0.42, 0.1]} castShadow={false} />
          <mesh geometry={rabbitEarGeo} material={rabbitMat} position={[0.05, 0.42, 0.1]} castShadow={false} />
        </group>
      ))}

      {/* Cat */}
      <group ref={catRef} position={[CAT_SPOT[0], 0, CAT_SPOT[1]]}>
        <mesh geometry={catBodyGeo} material={catMat} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        <mesh geometry={catHeadGeo} material={catMat} position={[0, 0.4, 0.18]} castShadow />
        <mesh
          ref={catTailRef}
          geometry={catTailGeo}
          material={catMat}
          position={[0, 0.2, -0.22]}
          rotation={[-0.6, 0, 0]}
          castShadow={false}
        />
      </group>

      {/* Birds */}
      {birdList.map((c, i) => (
        <group
          key={`bird-${i}`}
          ref={(el) => {
            birdRefs.current[i] = el
          }}
          position={[c.cx + c.radius, c.y, c.cz]}
          scale={1.4}
        >
          <mesh geometry={rabbitHeadGeo} material={birdMat} scale={[1.1, 0.8, 1.4]} castShadow={false} />
          <mesh
            ref={(el) => {
              wingRefs.current[i * 2] = el
            }}
            geometry={wingGeo}
            material={birdMat}
            position={[-0.16, 0.02, 0]}
            rotation={[0, 0.3, 0]}
            castShadow={false}
          />
          <mesh
            ref={(el) => {
              wingRefs.current[i * 2 + 1] = el
            }}
            geometry={wingGeo}
            material={birdMat}
            position={[0.16, 0.02, 0]}
            rotation={[0, -0.3, 0]}
            castShadow={false}
          />
        </group>
      ))}
    </group>
  )
}
