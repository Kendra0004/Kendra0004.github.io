import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useReducedMotion } from '../../state/useReducedMotion'
import {
  BOAT_LINE,
  BOAT_SPEED,
  boatPosition,
} from './villagerRoutes'

/**
 * The river boat (Phase 4): a small wooden boat drifting a slow
 * ping-pong line down the middle of the river — east of the bridge
 * (never under it), two units off both banks, clearly visible from
 * the default overview. It bobs gently, eases into each turn (the
 * easing drives both the position and the heading, so the bow never
 * snaps around), and the user has no control over it.
 *
 * Delta-time motion (capped for hidden tabs), zero per-frame
 * allocation, frozen under reduced motion.
 */

const HULL_W = 3.0
const HULL_D = 1.0

export function RiverBoat() {
  const reduced = useReducedMotion()
  const groupRef = useRef<THREE.Group>(null)
  const distRef = useRef(0)
  const yawRef = useRef(0)

  /* Shared materials — one copy for the whole boat. */
  const mats = useMemo(
    () => ({
      hull: new THREE.MeshStandardMaterial({ color: '#7a5638', roughness: 0.9 }),
      trim: new THREE.MeshStandardMaterial({ color: '#5d4130', roughness: 0.95 }),
      canopy: new THREE.MeshStandardMaterial({ color: '#d8c79a', roughness: 1 }),
    }),
    [],
  )

  useFrame((state, delta) => {
    const group = groupRef.current
    if (!group) return
    const dt = Math.min(delta, 0.1)
    if (!reduced) distRef.current += BOAT_SPEED * dt

    const pos = boatPosition(distRef.current)

    /* Heading: the eased position derivative flips at the ends where
       the speed passes through zero — damp toward it so the turn is
       a lazy pivot, never a snap. */
    const span = BOAT_LINE.toX - BOAT_LINE.fromX
    const cycle = 2 * span
    let m = distRef.current % cycle
    if (m < 0) m += cycle
    const forward = m <= span
    const targetYaw = forward ? 0 : Math.PI
    const elapsed = state.clock.elapsedTime
    const bobY = reduced ? 0 : Math.sin(elapsed * 1.2) * 0.045
    const roll = reduced ? 0 : Math.sin(elapsed * 0.9 + 1) * 0.03
    // Yaw damps with (approx) frame-rate-independent blending.
    const blend = 1 - Math.exp(-dt * 2.2)
    let dy = targetYaw - yawRef.current
    // Take the short way around (0 ↔ π are equidistant; pick consistently).
    if (dy > Math.PI) dy -= Math.PI * 2
    if (dy < -Math.PI) dy += Math.PI * 2
    yawRef.current += dy * blend

    group.position.set(pos.x, 0.06 + bobY, pos.z)
    group.rotation.y = yawRef.current
    group.rotation.z = roll
    // Slight pitch with the bob so the hull reads as floating.
    group.rotation.x = reduced ? 0 : Math.sin(elapsed * 1.2 + 0.6) * 0.02
  })

  return (
    <group ref={groupRef} position={[BOAT_LINE.fromX, 0.06, BOAT_LINE.z]} scale={1.2}>
      {/* Hull: long axis along X, ends slightly raised. */}
      <mesh material={mats.hull} position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[HULL_W, 0.3, HULL_D]} />
      </mesh>
      <mesh material={mats.trim} position={[HULL_W / 2 - 0.1, 0.3, 0]} rotation={[0, 0, 0.5]} castShadow={false}>
        <boxGeometry args={[0.5, 0.16, HULL_D - 0.12]} />
      </mesh>
      <mesh material={mats.trim} position={[-HULL_W / 2 + 0.1, 0.3, 0]} rotation={[0, 0, -0.5]} castShadow={false}>
        <boxGeometry args={[0.5, 0.16, HULL_D - 0.12]} />
      </mesh>
      {/* Small straw canopy amidships — the boat's silhouette. */}
      <mesh material={mats.canopy} position={[-0.3, 0.52, 0]} castShadow>
        <boxGeometry args={[1.3, 0.34, 0.8]} />
      </mesh>
      <mesh material={mats.trim} position={[-0.3, 0.72, 0]} castShadow={false}>
        <boxGeometry args={[1.4, 0.08, 0.9]} />
      </mesh>
      {/* Pole at the stern. */}
      <mesh material={mats.trim} position={[1.1, 0.55, -0.2]} rotation={[0.25, 0, 0.15]} castShadow={false}>
        <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
      </mesh>
    </group>
  )
}
