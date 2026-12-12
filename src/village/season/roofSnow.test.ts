import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { ROOF_NAME_RE, collectRoofMeshes } from './roofSnow'

/**
 * Phase 3.6 snow contracts:
 *  - the two cottages' procedural roofs carry the same `<id>_roof`
 *    naming as the Blender GLB roofs (that WAS the bug — unnamed
 *    cottage roofs never matched the snow shell filter),
 *  - ALL EIGHT buildings are therefore snow-eligible,
 *  - non-roof meshes stay clear.
 */

const BUILDINGS = [
  'cottage-a',
  'cottage-b',
  'VillageHall',
  'PostOffice',
  'InventorsWorkshop',
  'VillageLibrary',
  'TechnologyCenter',
  'MyHome',
] as const

function sceneWithNames(names: string[]): THREE.Scene {
  const scene = new THREE.Scene()
  const geo = new THREE.BoxGeometry(1, 1, 1)
  const mat = new THREE.MeshBasicMaterial()
  for (const name of names) {
    const mesh = new THREE.Mesh(geo, mat)
    mesh.name = name
    scene.add(mesh)
  }
  return scene
}

describe('roof snow naming', () => {
  it('matches the cottage roofs exactly like the GLB roofs', () => {
    for (const id of ['cottage-a', 'cottage-b'] as const) {
      expect(ROOF_NAME_RE.test(`${id}_roof`)).toBe(true)
      expect(ROOF_NAME_RE.test(`${id}_roofEdge`)).toBe(true)
    }
  })

  it('is still limited to roof-like suffixes', () => {
    expect(ROOF_NAME_RE.test('cottage-a_wall')).toBe(false)
    expect(ROOF_NAME_RE.test('cottage-a_window')).toBe(false)
    expect(ROOF_NAME_RE.test('cottage-a')).toBe(false)
  })
})

describe('collectRoofMeshes', () => {
  it('finds the roofs of all eight buildings (six GLBs + two cottages)', () => {
    const names = BUILDINGS.map((id) => `${id}_roof`)
    const meshes = collectRoofMeshes(sceneWithNames(names))
    expect(meshes).toHaveLength(8)
    const found = new Set(meshes.map((m) => m.name.replace(/_roof$/, '')))
    for (const id of BUILDINGS) expect(found.has(id)).toBe(true)
  })

  it('picks ridge caps too, and ignores walls, doors and glass', () => {
    const meshes = collectRoofMeshes(
      sceneWithNames([
        'cottage-b_roof',
        'cottage-b_roofEdge',
        'VillageHall_roofEdge',
        'PostOffice_postRoof',
        'InventorsWorkshop_shingle',
        'TechnologyCenter_gable',
        'cottage-b_wall',
        'VillageLibrary_door',
        'MyHome_glass',
        'PostOffice_postRed',
      ]),
    )
    expect(meshes.map((m) => m.name).sort()).toEqual(
      [
        'cottage-b_roof',
        'cottage-b_roofEdge',
        'VillageHall_roofEdge',
        'PostOffice_postRoof',
        'InventorsWorkshop_shingle',
        'TechnologyCenter_gable',
      ].sort(),
    )
  })

  it('skips roof-named geometry without normals (nothing to offset)', () => {
    const scene = sceneWithNames(['cottage-a_roof'])
    const bare = new THREE.BufferGeometry()
    bare.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
    const noNormals = new THREE.Mesh(bare, new THREE.MeshBasicMaterial())
    noNormals.name = 'cottage-b_roof'
    scene.add(noNormals)
    expect(collectRoofMeshes(scene).map((m) => m.name)).toEqual(['cottage-a_roof'])
  })
})
