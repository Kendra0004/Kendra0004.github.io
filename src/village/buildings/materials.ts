import * as THREE from 'three'

/**
 * Shared materials for the 3D village buildings — one instance per
 * surface type so meshes reuse GPU state instead of allocating
 * per-object. Kept outside component files for fast-refresh hygiene.
 */
export const MAT = {
  plaster: new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.95 }),
  plasterWarm: new THREE.MeshStandardMaterial({ color: '#ead9c2', roughness: 0.95 }),
  timber: new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.9 }),
  timberDark: new THREE.MeshStandardMaterial({ color: '#4a3325', roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ color: '#4f5b6b', roughness: 0.85 }),
  roofEdge: new THREE.MeshStandardMaterial({ color: '#3d4753', roughness: 0.85 }),
  stone: new THREE.MeshStandardMaterial({ color: '#a8a29a', roughness: 1 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: '#8d8880', roughness: 1 }),
  glass: new THREE.MeshStandardMaterial({
    color: '#ffe9c4',
    roughness: 0.4,
    emissive: '#ffd9a0',
    emissiveIntensity: 0.35,
  }),
  door: new THREE.MeshStandardMaterial({ color: '#7a5238', roughness: 0.85 }),
  lantern: new THREE.MeshStandardMaterial({
    color: '#f6e7c8',
    roughness: 0.6,
    emissive: '#ffcf8a',
    emissiveIntensity: 0.5,
  }),
  path: new THREE.MeshStandardMaterial({ color: '#d8b98b', roughness: 1 }),
  /* ---- Phase 3.4: the five detailed buildings ---- */
  /** Light wood — shelves, benches, sign boards, platform decking. */
  woodLight: new THREE.MeshStandardMaterial({ color: '#c9a876', roughness: 0.9 }),
  /** Pale planed wood — crates, workbench tops, frames. */
  woodPale: new THREE.MeshStandardMaterial({ color: '#e0c9a0', roughness: 0.9 }),
  /** Japanese post-box red (post office + postal signage). */
  postRed: new THREE.MeshStandardMaterial({ color: '#c93a2b', roughness: 0.65 }),
  /** Enamel white — post-box emblem, sign faces. */
  enamel: new THREE.MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.55 }),
  /** Painted metal — lamp posts, brackets, tool bodies. */
  metal: new THREE.MeshStandardMaterial({ color: '#5c5f66', roughness: 0.6, metalness: 0.25 }),
  metalDark: new THREE.MeshStandardMaterial({ color: '#3f4247', roughness: 0.7, metalness: 0.2 }),
  /** Rail steel (rails, saw blades). */
  rail: new THREE.MeshStandardMaterial({ color: '#8a8f96', roughness: 0.45, metalness: 0.4 }),
  /** Track ballast / platform concrete. */
  ballast: new THREE.MeshStandardMaterial({ color: '#9a938a', roughness: 1 }),
  concrete: new THREE.MeshStandardMaterial({ color: '#cfc9bd', roughness: 0.95 }),
  /** Book spines visible in the library windows. */
  bookRed: new THREE.MeshStandardMaterial({ color: '#b5493c', roughness: 0.9 }),
  bookBlue: new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.9 }),
  bookGreen: new THREE.MeshStandardMaterial({ color: '#5c8a5a', roughness: 0.9 }),
  bookOchre: new THREE.MeshStandardMaterial({ color: '#c99a3f', roughness: 0.9 }),
  /** Cool workstation screens behind the technology-centre glass. */
  screen: new THREE.MeshStandardMaterial({
    color: '#cfe6ff',
    roughness: 0.35,
    emissive: '#9fc8ff',
    emissiveIntensity: 0.45,
  }),
  /** Station sign board enamel blue. */
  signBlue: new THREE.MeshStandardMaterial({ color: '#3d5a80', roughness: 0.6 }),
  /** Hedges and clipped garden shrubs. */
  hedge: new THREE.MeshStandardMaterial({ color: '#5f8f5a', roughness: 1 }),
  /** Roof shingles for the workshop lean-to / station canopy. */
  shingle: new THREE.MeshStandardMaterial({ color: '#6b5546', roughness: 0.9 }),
  /** Muted red-brown roof tiles of the post office. */
  postRoof: new THREE.MeshStandardMaterial({ color: '#8a5a4a', roughness: 0.85 }),
  /** Garden flowers. */
  flowerPink: new THREE.MeshStandardMaterial({ color: '#f7b6c9', roughness: 1 }),
  flowerYellow: new THREE.MeshStandardMaterial({ color: '#f6e27a', roughness: 1 }),
  /** Clipped garden shrubs. */
  shrubLight: new THREE.MeshStandardMaterial({ color: '#8fc47a', roughness: 1 }),
  /** Darker garden shrubs. */
  shrubDark: new THREE.MeshStandardMaterial({ color: '#7ab86a', roughness: 1 }),
  /** Loose stone scatter. */
  stoneScatter: new THREE.MeshStandardMaterial({ color: '#9b958c', roughness: 1 }),
} as const
