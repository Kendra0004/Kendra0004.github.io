import { useMemo } from 'react'
import * as THREE from 'three'
import { useSeasonConfig } from '../season/seasonHooks'

/**
 * Sky dome + distant scenery for the isometric village.
 * A single inverted sphere with a pink-afternoon gradient shader (no
 * post-processing), layered mountain ridges and a forest line on the
 * horizon — all unlit so the palette stays exactly as authored.
 * (Phase 3.6: the cloud slabs are gone — the sky is cloudless in all
 * four seasons.)
 */

const SKY_VERT = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SKY_FRAG = /* glsl */ `
  varying vec3 vPos;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  void main() {
    vec3 dir = normalize(vPos);
    float h = clamp(dir.y, -1.0, 1.0);
    vec3 col = h > 0.12
      ? mix(uMid, uTop, smoothstep(0.12, 0.75, h))
      : mix(uHorizon, uMid, smoothstep(-0.05, 0.12, h));
    // Warm sun glow low in the western sky.
    float sun = pow(max(dot(dir, normalize(uSunDir)), 0.0), 48.0);
    float halo = pow(max(dot(dir, normalize(uSunDir)), 0.0), 6.0);
    col += uSunColor * (sun * 0.9 + halo * 0.16);
    gl_FragColor = vec4(col, 1.0);
  }
`

export function SkyDome({ night }: { night: boolean }) {
  const config = useSeasonConfig(night)
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(config.skyTop) },
      uMid: { value: new THREE.Color(config.skyMid) },
      uHorizon: { value: new THREE.Color(config.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.34, 0.5) },
      uSunColor: { value: new THREE.Color(config.sunColor) },
    }),
    [config.skyTop, config.skyMid, config.skyHorizon, config.sunColor],
  )
  return (
    /* name="sky-dome" is the tap router's sky test (VillageGames). */
    <mesh name="sky-dome" scale={[-1, 1, 1]} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[420, 32, 16]} />
      <shaderMaterial
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
        uniforms={uniforms}
        depthWrite={false}
        side={THREE.BackSide}
      />
    </mesh>
  )
}

