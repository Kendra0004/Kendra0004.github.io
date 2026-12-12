import * as THREE from 'three'

/**
 * Which meshes earn a winter snow shell — the pure, testable half of
 * WinterSnow.tsx (kept in its own module so the component file only
 * exports components).
 *
 * The name contract: a roof mesh is `<buildingId>_roof`,
 * `<buildingId>_shingle`, `<buildingId>_postRoof`,
 * `<buildingId>_roofEdge` or `<buildingId>_gable`. The six Blender
 * GLBs carry these names on their joined roof meshes, and every
 * procedural roof (the two cottages + each GLB's fallback) gets the
 * same naming through `Roof`'s `snowName` prop — so ALL EIGHT
 * buildings match, not just the GLBs.
 */
export const ROOF_NAME_RE = /_(roof|shingle|postRoof|roofEdge|gable)$/i

/** Every snow-eligible roof mesh currently in the scene (same filter
 *  the shell builder uses, so the shell count always matches this list). */
export function collectRoofMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const roofMeshes: THREE.Mesh[] = []
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || !ROOF_NAME_RE.test(mesh.name)) return
    if (!mesh.geometry.getAttribute('position') || !mesh.geometry.getAttribute('normal')) return
    roofMeshes.push(mesh)
  })
  return roofMeshes
}
