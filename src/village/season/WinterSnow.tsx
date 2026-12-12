import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useSeasonConfig } from './seasonHooks'
import { collectRoofMeshes } from './roofSnow'

/**
 * Winter roof snow.
 *
 * For every mesh whose name marks a roof (the joined GLB meshes are
 * named e.g. "VillageLibrary_roof", "TechnologyCenter_shingle",
 * "PostOffice_postRoof", "..._roofEdge"; the procedural roofs carry
 * their building id the same way — "cottage-a_roof", "VillageHall_roofEdge"),
 * the geometry is cloned and inflated along its normals by a few
 * centimetres. The copy is a snow shell that follows the real roof
 * shape exactly — ALL EIGHT buildings (six Blender GLBs + the two
 * cottages, plus any procedural fallback) get snow on their actual
 * gables, skillions and ridges without a scene-wide white overlay and
 * without touching the original geometry.
 *
 * Built and faded from useFrame (throttled) so it also works when the
 * page loads with winter already persisted — GLB roofs arrive after
 * the first render (and the cottages are there from frame one), so the
 * roof set is RE-CHECKED every few frames and the shells are rebuilt
 * whenever it changes (arriving GLBs add roofs, a failed GLB swap can
 * remove them). A mount-time effect would see an empty scene.
 */

const SNOW_THICKNESS = 0.07

function buildSnow(roofMeshes: THREE.Mesh[], scene: THREE.Scene): THREE.Group | null {
  if (roofMeshes.length === 0) return null

  const mat = new THREE.MeshStandardMaterial({
    color: '#f4f8fc',
    roughness: 0.85,
    transparent: true,
    opacity: 0,
  })
  const group = new THREE.Group()
  for (const mesh of roofMeshes) {
    const src = mesh.geometry
    const geo = src.clone()
    const pos = geo.getAttribute('position') as THREE.BufferAttribute
    const norm = geo.getAttribute('normal') as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) + norm.getX(i) * SNOW_THICKNESS,
        pos.getY(i) + norm.getY(i) * SNOW_THICKNESS,
        pos.getZ(i) + norm.getZ(i) * SNOW_THICKNESS,
      )
    }
    pos.needsUpdate = true
    const shell = new THREE.Mesh(geo, mat)
    shell.matrixAutoUpdate = false
    shell.matrix.copy(mesh.matrixWorld)
    group.add(shell)
  }
  if (group.children.length === 0) return null
  group.updateMatrixWorld(true)
  scene.add(group)
  // Debug/e2e hook: how many roof shells are currently built.
  document.body.dataset.winterSnow = String(group.children.length)
  return group
}

function disposeSnow(scene: THREE.Scene, group: THREE.Group): void {
  scene.remove(group)
  for (const child of group.children) {
    const shell = child as THREE.Mesh
    shell.geometry.dispose()
  }
  const mat = (group.children[0] as THREE.Mesh | undefined)?.material as
    | THREE.MeshStandardMaterial
    | undefined
  mat?.dispose()
}

export function WinterSnow() {
  const scene = useThree((s) => s.scene)
  const config = useSeasonConfig()
  const snowRef = useRef<THREE.Group | null>(null)
  const frameRef = useRef(0)

  useFrame((_, delta) => {
    frameRef.current += 1
    const group = snowRef.current

    if (!config.snow) {
      // Leaving winter: fade the shells out, then dispose them.
      if (!group) return
      const mat = (group.children[0] as THREE.Mesh | undefined)?.material as
        | THREE.MeshStandardMaterial
        | undefined
      if (mat) {
        mat.transparent = true
        mat.opacity = Math.max(0, mat.opacity - delta / 0.4)
        if (mat.opacity <= 0) {
          disposeSnow(scene, group)
          snowRef.current = null
          delete document.body.dataset.winterSnow
        }
      }
      return
    }

    // Keep the shells in sync with the scene: GLB roofs land after the
    // cottages, and a fallback swap can add or remove roofs later.
    if (frameRef.current % 15 === 0) {
      const roofs = collectRoofMeshes(scene)
      if (!group || group.children.length !== roofs.length) {
        if (group) disposeSnow(scene, group)
        snowRef.current = buildSnow(roofs, scene)
      }
    }

    // Fade the current shells in over ~0.6 s (no popping) — also
    // covers a fresh rebuild while GLBs were still loading.
    const current = snowRef.current
    if (!current) return
    const mat = (current.children[0] as THREE.Mesh | undefined)?.material as
      | THREE.MeshStandardMaterial
      | undefined
    if (mat && mat.opacity < 1) {
      mat.opacity = Math.min(1, mat.opacity + delta / 0.6)
      if (mat.opacity >= 1) mat.transparent = false
    }
  })

  return null
}
