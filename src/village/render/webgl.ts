/**
 * WebGL feature detection shared by the renderer (VillageCanvas3D)
 * and the HUD (no canvas → no festival toggle). Kept out of the
 * component file so the fast-refresh export rule stays happy.
 */
export function detectWebGL(): boolean {
  try {
    if (typeof document === 'undefined') return false
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl')
    return gl !== null
  } catch {
    return false
  }
}
