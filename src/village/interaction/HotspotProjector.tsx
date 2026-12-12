import type { RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { villageLocations } from '../locations'
import { pxToWorld } from './cameraTransitions'

/**
 * Projects each building's world anchor onto the screen and positions
 * the DOM hotspot buttons imperatively — the same proven pattern the
 * 2D renderer used (zero React rerenders during camera movement).
 *
 * The buttons themselves live OUTSIDE the canvas (see
 * VillageCanvas3D), so they stay in the accessibility tree while the
 * canvas keeps role="img".
 */

/** Anchor height above the ground per building (roof/gate line). */
const ANCHOR_Y: Record<string, number> = {
  home: 5.6,
  library: 5.8,
  'tech-center': 5.0,
  workshop: 5.6,
  station: 5.6,
  'post-office': 4.8,
}

export interface HotspotProjectorProps {
  /** Shared registry of the overlay buttons, keyed by location id. */
  btnRefs: RefObject<Map<string, HTMLButtonElement>>
}

const _v = new THREE.Vector3()

export function HotspotProjector({ btnRefs }: HotspotProjectorProps) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  useFrame(() => {
    const map = btnRefs.current
    if (!map || map.size === 0) return
    for (const location of villageLocations) {
      const btn = map.get(location.id)
      if (!btn) continue
      const { x, z } = pxToWorld(location.x, location.y)
      _v.set(x, ANCHOR_Y[location.id] ?? 5, z)
      _v.project(camera)
      const behind = _v.z > 1
      // Behind the camera → park off-screen; the button must stay in
      // the DOM (focusable) at all times for keyboard users.
      if (behind) {
        btn.style.transform = 'translate3d(-9999px, -9999px, 0)'
        continue
      }
      const sx = (_v.x * 0.5 + 0.5) * size.width
      const sy = (-_v.y * 0.5 + 0.5) * size.height
      btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`
    }
  })

  return null
}
