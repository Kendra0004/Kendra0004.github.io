import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { useSeason, useSeasonConfig } from './seasonHooks'

/**
 * Winter dusting on the evergreen vegetation that ships inside the
 * GLBs (hedges and shrubs keep their geometry year-round). The shared
 * material colours are lerped toward snow and restored on the way
 * out — originals are memoised per material so repeated switching
 * never drifts the palette.
 */

const SNOW_TINT = '#e8eef4'
const MATCH_RE = /hedge|shrub/i

export function WinterVegetation() {
  const scene = useThree((s) => s.scene)
  const config = useSeasonConfig()
  const { target, transition } = useSeason()
  const originals = useRef(new Map<THREE.Material, string>())

  // Snow amount for the tint: blends with the same transition the
  // rest of the environment uses (0 → 1 toward winter, 1 → 0 out).
  let amount = target === 'winter' ? 1 : 0
  if (transition) amount = transition.to === 'winter' ? transition.t : 1 - transition.t
  if (!config.snow && !transition) amount = 0

  useEffect(() => {
    if (amount === 0 && originals.current.size === 0) return
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.material) return
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const m of mats) {
        if (!MATCH_RE.test(m.name)) continue
        const mat = m as THREE.MeshStandardMaterial
        if (!mat.color) continue
        if (!originals.current.has(m)) originals.current.set(m, `#${mat.color.getHexString()}`)
        const orig = new THREE.Color(originals.current.get(m) as string)
        mat.color.copy(orig).lerp(new THREE.Color(SNOW_TINT), amount * 0.7)
      }
    })
  }, [amount, scene])

  return null
}
