import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from '../../state/useReducedMotion'
import { useSeason } from '../season/seasonHooks'
import type { Season } from '../season/seasonTypes'
import { DRAG_THRESHOLD_PX } from '../interaction/orbitControl'
import {
  LANTERN_POOL_SIZE,
  clearLanterns,
  createLanternPool,
  lanternOpacity,
  spawnLantern,
  stepLanterns,
  type Lantern,
} from './lanterns'

/**
 * Village mini-games inside the canvas: the lantern festival pool
 * plus the single tap router that feeds it.
 *
 * Tap rules (identical to the camera drag, so the two never fight):
 *  - press starts on the empty canvas (e.target === canvas — HUD and
 *    hotspot buttons are never captured),
 *  - the pointer travels < DRAG_THRESHOLD_PX before release (a drag
 *    rotates the camera and spawns nothing),
 *  - with the festival on, a tap spawns a lantern at the first
 *    thing the ray meets — ground, buildings, trees or sky
 *    alike; with it off, nothing spawns.
 *
 * Lanterns render even when the festival is off (pool stays
 * empty), so the tap router stays inert under reduced motion
 * while the floating lanterns — like the animals and the boat
 * — stay frozen.
 */

const LANTERN_NAME = 'lantern'

/* Shared lantern geometry (module scope = one copy): a lathe gives the
   paper lantern its rounded silhouette in a single mesh, so one
   declarative material per lantern carries the seasonal tint and the
   end-of-life fade. */
const lanternGeo = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.05, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.3, 0.12),
    new THREE.Vector2(0.34, 0.45),
    new THREE.Vector2(0.3, 0.78),
    new THREE.Vector2(0.18, 0.88),
    new THREE.Vector2(0.05, 0.9),
  ],
  10,
)

/** Warm paper tints, shifted by season. */
const SEASON_TINTS: Record<Season, readonly string[]> = {
  spring: ['#f8c6d4', '#ffe9f0'],
  summer: ['#ffd98e', '#fff3cf'],
  autumn: ['#f0a868', '#ffd9a8'],
  winter: ['#d8e9ff', '#f0f6ff'],
}

/** Radial warm glow texture for the additive lantern halo. */
function createGlowTexture(): THREE.Texture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,214,120,1)')
  g.addColorStop(0.3, 'rgba(255,120,50,0.55)')
  g.addColorStop(1, 'rgba(255,120,50,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

export interface VillageGamesProps {
  festivalOn: boolean
}

export function VillageGames({ festivalOn }: VillageGamesProps) {
  const reduced = useReducedMotion()
  const { target: season } = useSeason()
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)

  /* Pool built once (in an effect — refs are never touched during
     render); lantern visuals are imperative, zero React rerenders
     while the festival runs. */
  const poolRef = useRef<Lantern[] | null>(null)
  const groupRefs = useRef<(THREE.Group | null)[]>([])
  const activeRef = useRef(-1)

  const lanternOn = festivalOn && !reduced
  const lanternOnRef = useRef(lanternOn)

  /* Per-lantern materials, captured by ref callbacks (never read
     during render). */
  const matRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]
  )
  const glowRefs = useRef<(THREE.Sprite | null)[]>([])
  const glowMatRefs = useRef<(THREE.SpriteMaterial | null)[]>([])

  const glowTexture = useMemo(() => createGlowTexture(), [])

  useEffect(() => {
    poolRef.current ??= createLanternPool()
  }, [])
  useEffect(() => {
    lanternOnRef.current = lanternOn
  }, [lanternOn])
  /* Seasonal paper tints (R3F disposes the declarative materials). */
  useEffect(() => {
    const tints = SEASON_TINTS[season]
    matRefs.current.forEach((m, i) => m?.color.set(tints[i % tints.length]))
  }, [season])

  /* Festival off (or reduced motion) clears the sky at once. */
  useEffect(() => {
    if (lanternOn) return
    const pool = poolRef.current
    if (!pool) return
    clearLanterns(pool)
    activeRef.current = -1
  }, [lanternOn])

  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])

  /* ---- Tap routing (window listeners, same pattern as the camera) ---- */
  useEffect(() => {
    const canvas = gl.domElement
    let pointerId = -1
    let startX = 0
    let startY = 0

    const handleTap = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      // Tap anywhere: the first thing the ray meets (or a point
      // 40 units along the ray when nothing is hit) is the spawn
      // site — ground, buildings, trees or sky alike.
      let point: THREE.Vector3 | null = null
      const hits = raycaster.intersectObjects(scene.children, true)
      if (hits.length > 0) {
        point = hits[0].point
      } else {
        point = new THREE.Vector3()
        point.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 40)
      }
      if (!lanternOnRef.current || !point) return
      spawnLantern(
        poolRef.current!,
        point.x,
        point.y,
        point.z,
        performance.now(),
      )
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (e.target !== canvas) return
      pointerId = e.pointerId
      startX = e.clientX
      startY = e.clientY
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      pointerId = -1
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (dx * dx + dy * dy >= DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) return
      handleTap(e.clientX, e.clientY)
    }
    const onCancel = () => {
      pointerId = -1
    }

    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [gl, camera, scene, raycaster, ndc])

  /* ---- Frame loop: step the pool, write transforms (no alloc) ---- */
  useFrame((state, delta) => {
    const pool = poolRef.current
    if (!pool) return
    const now = performance.now()
    const count = stepLanterns(pool, Math.min(delta, 0.1) * 1000, now)
    if (count !== activeRef.current) {
      activeRef.current = count
      state.gl.domElement.dataset.lanterns = String(count)
    }
    /* Festival night flag (festival on, not reduced motion). */
    const nightVal = lanternOnRef.current ? 'on' : 'off'
    if (state.gl.domElement.dataset.night !== nightVal) {
      state.gl.domElement.dataset.night = nightVal
    }
    for (let i = 0; i < pool.length; i++) {
      const l = pool[i]
      const group = groupRefs.current[i]
      if (!group) continue
      group.visible = l.active
      if (!l.active) continue
      const age = now - l.born
      group.position.set(
        l.x + Math.sin(now * 0.0011 + l.sway) * 0.7,
        l.y,
        l.z + Math.cos(now * 0.0009 + l.sway) * 0.4,
      )
      group.rotation.z = Math.sin(now * 0.001 + l.sway) * 0.08
      const mat = matRefs.current[i]
      if (mat) mat.opacity = lanternOpacity(age)
      const glowMat = glowMatRefs.current[i]
      if (glowMat) glowMat.opacity = lanternOpacity(age)
    }
  })

  return (
    <group name="games">
      {Array.from({ length: LANTERN_POOL_SIZE }, (_, i) => (
        <group
          key={i}
          name={LANTERN_NAME}
          visible={false}
          ref={(el) => {
            groupRefs.current[i] = el
          }}
        >
          <mesh geometry={lanternGeo} position={[0, 0.02, 0]}>
            <meshBasicMaterial
              ref={(m: THREE.MeshBasicMaterial | null) => {
                matRefs.current[i] = m
              }}
              color="#fff1d0"
              transparent
              depthWrite={false}
            />
          </mesh>
          <sprite
            ref={(el: THREE.Sprite | null) => {
              glowRefs.current[i] = el
            }}
            scale={[1.9, 1.9, 1]}
          >
            <spriteMaterial
              ref={(m: THREE.SpriteMaterial | null) => {
                glowMatRefs.current[i] = m
              }}
              map={glowTexture}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>
      ))}
    </group>
  )
}
