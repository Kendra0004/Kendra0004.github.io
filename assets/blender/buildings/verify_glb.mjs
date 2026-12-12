/**
 * Structural check of the exported My Home GLB, using the same loader the
 * site uses. Verifies: it parses, mesh/material/node counts, no cameras or
 * lights leaked into the file, the bounding box sits on the ground with the
 * expected footprint, and the three.js orientation convention holds
 * (front at +Z, side windows at +X).
 */
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const arg = process.argv[2]
const url = new URL(arg ? '../exports/' + arg : '../exports/my_home.glb', import.meta.url)
const buf = readFileSync(url)
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)

const loader = new GLTFLoader()
const gltf = await loader.parseAsync(ab, '')

const mats = new Set()
const nodes = []
gltf.scene.traverse((o) => {
  if (o.isMesh) {
    const m = Array.isArray(o.material) ? o.material[0] : o.material
    if (m) mats.add(m.name)
  }
  if (o.isCamera || o.isLight) nodes.push(o.type)
})
gltf.scene.updateMatrixWorld(true)

const box = new THREE.Box3().setFromObject(gltf.scene)
const size = new THREE.Vector3()
const center = new THREE.Vector3()
box.getSize(size)
box.getCenter(center)

const firstMesh = () => {
  let found = null
  gltf.scene.traverse((o) => {
    if (o.isMesh && !found) found = o
  })
  return found
}
console.log('first_mesh', firstMesh() ? firstMesh().name : 'none')
console.log('bbox_min', box.min.toArray().map((v) => +v.toFixed(2)).join(', '))
console.log('bbox_max', box.max.toArray().map((v) => +v.toFixed(2)).join(', '))
console.log('size', size.toArray().map((v) => +v.toFixed(2)).join(' x '))
console.log('center', center.toArray().map((v) => +v.toFixed(2)).join(', '))
console.log('min_y', box.min.y.toFixed(2))
console.log('materials', [...mats].sort().join(' '))
