import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useReducedMotion } from '../../state/useReducedMotion'
import {
  createWalkerState,
  routeGeom,
  sampleRoute,
  stepWalker,
  type WalkerRoute,
  type WalkerState,
} from './villagerRoutes'

/**
 * Walking villagers (Phase 4): a handful of stylised figures strolling
 * the existing dirt paths — never through buildings, stairs or each
 * other (routes are pairwise disjoint, see villagerRoutes.ts).
 *
 * Performance: SHARED geometry (one capsule, one head, one hat) and a
 * handful of shared materials across all villagers; motion advances
 * with delta time (capped, so a resumed hidden tab never teleports),
 * all state lives in refs (zero per-frame allocation), and reduced
 * motion freezes everyone in place. No interaction, no following the
 * camera — they are scenery that breathes.
 */

/** Shared geometry — created once, reused by every villager. */
const bodyGeo = new THREE.CapsuleGeometry(0.17, 0.52, 4, 10)
const headGeo = new THREE.SphereGeometry(0.135, 10, 8)
const hatGeo = new THREE.ConeGeometry(0.24, 0.13, 12)

/** Shared materials: skin, straw, and four clothing colours. */
const skinMat = new THREE.MeshStandardMaterial({ color: '#f0c9a0', roughness: 0.9 })
const hatMat = new THREE.MeshStandardMaterial({ color: '#d9b06a', roughness: 1 })
const clothMats = [
  new THREE.MeshStandardMaterial({ color: '#5b7fa6', roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: '#a65b6b', roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: '#6b8f5b', roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: '#8f7bb5', roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: '#c98a4b', roughness: 0.95 }),
]

export interface VillagersProps {
  routes: readonly WalkerRoute[]
}

interface WalkerRuntime {
  route: WalkerRoute
  geom: { points: [number, number][]; length: number }
  st: WalkerState
  phase: number
}

export function Villagers({ routes }: VillagersProps) {
  const reduced = useReducedMotion()
  const groupRefs = useRef<(THREE.Group | null)[]>([])
  const runtimesRef = useRef<WalkerRuntime[]>([])

  /* Runtime state lives in a ref (built once per route set, mutated
     only inside the frame loop — no render-time writes). */
  useEffect(() => {
    runtimesRef.current = routes.map((route, i) => {
      const geom = routeGeom(route.tiles)
      const len = geom.length
      // Spread the walkers along their routes so they never start
      // bunched (and ping-pong walkers begin mid-stride, not at an
      // end where they would immediately rest).
      const offset = route.loop
        ? (i * len) / Math.max(1, routes.length)
        : (len * (i + 1)) / (routes.length + 1)
      return { route, geom, st: createWalkerState(offset), phase: i * 1.7 }
    })
  }, [routes])

  useFrame((state, delta) => {
    const runtimes = runtimesRef.current
    if (runtimes.length === 0) return
    // Cap dt: after a hidden tab the clock jumped, walkers must not.
    const dt = Math.min(delta, 0.1)
    const now = state.clock.elapsedTime * 1000
    for (let i = 0; i < runtimes.length; i++) {
      const rt = runtimes[i]
      const group = groupRefs.current[i]
      if (!group) continue
      if (!reduced) {
        stepWalker(rt.route, rt.st, dt, now)
        rt.phase += dt * rt.route.speed * 6
      }
      const s = sampleRoute(rt.geom.points, rt.route.loop, rt.st.dist)
      // Face the direction of travel (ping-pong walkers reverse).
      const heading = rt.route.loop || rt.st.dir === 1 ? s.heading : s.heading + Math.PI
      // Gentle stroll bob + sway — subtle, never a bounce.
      const bob = reduced ? 0 : Math.abs(Math.sin(rt.phase)) * 0.035
      group.position.set(s.x, bob, s.z)
      group.rotation.y = heading
      group.rotation.z = reduced ? 0 : Math.sin(rt.phase) * 0.03
    }
  })

  return (
    <group>
      {routes.map((route, i) => (
        <group
          key={route.id}
          ref={(el) => {
            groupRefs.current[i] = el
          }}
        >
          <mesh geometry={bodyGeo} material={clothMats[i % clothMats.length]} position={[0, 0.62, 0]} castShadow />
          <mesh geometry={headGeo} material={skinMat} position={[0, 1.06, 0]} castShadow />
          <mesh geometry={hatGeo} material={hatMat} position={[0, 1.17, 0]} castShadow={false} />
        </group>
      ))}
    </group>
  )
}
