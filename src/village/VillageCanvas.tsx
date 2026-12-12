import { useEffect, useRef } from 'react'
import { getReducedMotion } from '../state/useReducedMotion'
import { type Camera } from './world/types'
import { parseWorld } from './world/mapData'
import { buildStaticWorld } from './render/atlas'
import { drawBackground } from './render/background'
import { buildingCamera, easeCamera, overviewCamera, type View } from './render/camera'
import { viewportMetrics } from './render/scale'
import { createPetals, drawPetals, drawWaterShimmer, updatePetals } from './render/animation'
import { drawBuildingHighlight } from './render/highlight'
import { hotspotForLocation, type VillagePhase } from './navigation'
import { villageLocations } from './locations'

/**
 * Illustrated village renderer: one rAF loop outside React, zero
 * re-renders per frame. The canvas is full-bleed — it covers the whole
 * viewport at any aspect ratio (logical frame tracks the CSS aspect,
 * DPR-aware backing, pixelated upscale). Layers: meadow base → backdrop
 * (sky/mountains/forest/meadow) → static world → water shimmer → warm
 * light → selection highlight → foreground petals.
 *
 * Navigation is camera-based: scripted eased flights between the
 * zoomed-out overview and a focused building. The DOM hotspot buttons
 * are repositioned imperatively each frame so they always track the
 * camera without React state changes.
 */

const FLIGHT_MS = 1100

interface VillageCanvasProps {
  phase: VillagePhase
  selectedId: string | null
  hoverId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  /** Camera reached the selected building (content may open). */
  onArrive: () => void
  /** Camera reached the overview again. */
  onReturnEnd: () => void
}

interface Layout {
  /** CSS px per logical px (hotspot placement). */
  scale: number
  wrapW: number
  wrapH: number
}

export function VillageCanvas({
  phase,
  selectedId,
  hoverId,
  onSelect,
  onHover,
  onArrive,
  onReturnEnd,
}: VillageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef(new Map<string, HTMLButtonElement>())

  // Latest props for the imperative loop (never restarts the effect).
  const stateRef = useRef({ phase, selectedId, hoverId })
  const cbRef = useRef({ onSelect, onHover, onArrive, onReturnEnd })
  useEffect(() => {
    stateRef.current = { phase, selectedId, hoverId }
    cbRef.current = { onSelect, onHover, onArrive, onReturnEnd }
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    /* ---- World setup (once) ---- */
    const world = parseWorld()
    const baked = buildStaticWorld(world)
    const petals = createPetals({ w: 480, h: 270 })
    const sakuraTrees = world.objects.filter((o) => o.kind === 'sakura')
    const mapSize = { w: world.widthPx, h: world.heightPx }

    const vantageKeyFor = (s: { phase: VillagePhase; selectedId: string | null }): string =>
      (s.phase === 'transitioning' || s.phase === 'contentOpen') && s.selectedId
        ? `b:${s.selectedId}`
        : 'overview'
    const vantageFor = (key: string): Camera =>
      key === 'overview'
        ? overviewCamera(world, view)
        : buildingCamera(
            world.buildings.find((b) => b.kind === key.slice(2)) ?? world.buildings[0],
            world,
            view,
          )

    /* ---- Full-bleed sizing: canvas == viewport, DPR-aware ---- */
    let view: View = { w: 480, h: 270 }
    let deviceScale = 1
    const layout: Layout = { scale: 1, wrapW: 0, wrapH: 0 }

    const ctx = canvas.getContext('2d')

    const resize = () => {
      const cssW = wrap.clientWidth
      const cssH = wrap.clientHeight
      if (cssW <= 0 || cssH <= 0) return
      const m = viewportMetrics(cssW, cssH, window.devicePixelRatio || 1)
      view = { w: m.viewW, h: m.viewH }
      deviceScale = m.deviceScale
      layout.scale = cssW / m.viewW
      layout.wrapW = cssW
      layout.wrapH = cssH
      canvas.style.width = `${cssW}px`
      canvas.style.height = `${cssH}px`
      if (canvas.width !== m.backingW || canvas.height !== m.backingH) {
        canvas.width = m.backingW // resets context state
        canvas.height = m.backingH
        if (ctx) ctx.imageSmoothingEnabled = false
      }
      // Recompute the vantage for the new aspect (mid-flight: retarget).
      const vantage = vantageFor(currentKey)
      if (flight) flight.to = vantage
      else camera = vantage
      // Keep ambient petals inside the new frame.
      for (const p of petals) {
        if (p.x > view.w) p.x = p.x % view.w
        if (p.y > view.h) p.y = p.y % view.h
      }
    }

    // Deep link (?section=…) starts already focused on the building.
    let currentKey = vantageKeyFor(stateRef.current)
    let camera = vantageFor(currentKey)
    let flight: { from: Camera; to: Camera; start: number } | null = null
    let arriveSent = false
    let returnSent = false

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(wrap)

    /* ---- Loop ---- */
    let frame = 0
    let last = performance.now()
    const start = last
    let lastDataset = ''
    const reduced = getReducedMotion()

    const positionHotspots = (): void => {
      for (const location of villageLocations) {
        const btn = btnRefs.current.get(location.id)
        if (!btn) continue
        const rect = hotspotForLocation(location.id, world)
        if (!rect) continue

        let x = (rect.x - camera.x) * camera.zoom * layout.scale
        let y = (rect.y - camera.y) * camera.zoom * layout.scale
        let w = rect.w * camera.zoom * layout.scale
        let h = rect.h * camera.zoom * layout.scale

        // Comfortable touch/click target even when zoomed out.
        const minW = 44
        const minH = 44
        if (w < minW) {
          x -= (minW - w) / 2
          w = minW
        }
        if (h < minH) {
          y -= (minH - h) / 2
          h = minH
        }

        const offscreen =
          layout.wrapW > 0 &&
          (x + w < 0 || y + h < 0 || x > layout.wrapW || y > layout.wrapH)
        btn.style.left = `${Math.round(x)}px`
        btn.style.top = `${Math.round(y)}px`
        btn.style.width = `${Math.round(w)}px`
        btn.style.height = `${Math.round(h)}px`
        btn.style.visibility = offscreen ? 'hidden' : 'visible'
      }
    }

    // Position hotspots immediately: correct before the first painted
    // frame, and available in DOM-only test environments.
    positionHotspots()

    if (!ctx) return // no 2D context (e.g. jsdom): DOM-only fallback
    ctx.imageSmoothingEnabled = false

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) // clamp long tabs
      last = now
      const t = (now - start) / 1000
      const state = stateRef.current

      /* ---- Camera: scripted flights between fixed vantages ---- */
      const desiredKey = vantageKeyFor(state)
      if (desiredKey !== currentKey) {
        currentKey = desiredKey
        flight = { from: camera, to: vantageFor(desiredKey), start: now }
        arriveSent = false
        returnSent = false
      }
      if (flight) {
        const progress = reduced ? 1 : (now - flight.start) / FLIGHT_MS
        camera = easeCamera(flight.from, flight.to, progress)
        if (progress >= 1) {
          camera = flight.to
          flight = null
          if (currentKey !== 'overview' && state.phase === 'transitioning' && !arriveSent) {
            arriveSent = true
            cbRef.current.onArrive()
          } else if (currentKey === 'overview' && state.phase === 'returning' && !returnSent) {
            returnSent = true
            cbRef.current.onReturnEnd()
          }
        }
      }

      /* Ambient animation */
      if (!reduced) updatePetals(petals, dt, t, view)

      /* ---- Draw (logical frame → device pixels via deviceScale) ---- */
      const k = deviceScale
      ctx.setTransform(k, 0, 0, k, 0, 0)
      // Meadow base — safety fill under the backdrop (never a paper frame).
      ctx.fillStyle = '#96c77e'
      ctx.fillRect(0, 0, view.w, view.h)
      drawBackground(ctx, camera, camera.zoom, view, mapSize)

      // World layer (scaled + panned by the camera).
      const zoom = camera.zoom
      const zk = zoom * k
      ctx.setTransform(zk, 0, 0, zk, -camera.x * zk, -camera.y * zk)
      ctx.drawImage(baked.canvas, 0, 0)
      if (!reduced) {
        drawWaterShimmer(ctx, baked.waterCells, t, {
          x0: camera.x,
          y0: camera.y,
          x1: camera.x + view.w / zoom,
          y1: camera.y + view.h / zoom,
        })
      }
      ctx.setTransform(k, 0, 0, k, 0, 0)

      // Warm afternoon light.
      ctx.fillStyle = 'rgba(255, 205, 150, 0.055)'
      ctx.fillRect(0, 0, view.w, view.h)

      // Selection highlights (hover + active).
      for (const location of villageLocations) {
        const rect = hotspotForLocation(location.id, world)
        if (!rect) continue
        drawBuildingHighlight(
          ctx,
          rect,
          camera,
          zoom,
          {
            hover: state.hoverId === location.id,
            active: state.selectedId === location.id && state.phase !== 'overview',
          },
          t,
          reduced,
          view,
        )
      }

      // Gentle blossom sway on the cherry trees (screen space).
      if (!reduced) {
        const dot = Math.max(1, Math.round(2 * zoom))
        for (const tree of sakuraTrees) {
          const wx = tree.tx * 16 + 8
          const wy = (tree.ty + 1) * 16 - 20
          const sx = Math.round((wx - camera.x) * zoom)
          const sy = Math.round((wy - camera.y) * zoom)
          if (sx < -8 || sy < -8 || sx > view.w + 8 || sy > view.h + 8) continue
          const sway = Math.sin(t * 1.8 + tree.tx * 0.7)
          ctx.fillStyle = '#fbdce6'
          ctx.fillRect(sx - Math.round(7 * zoom) + Math.round(sway), sy - Math.round(3 * zoom), dot, dot)
          ctx.fillRect(sx + Math.round(5 * zoom) - Math.round(sway), sy + Math.round(1 * zoom), dot, dot)
          ctx.fillStyle = '#f4b9cb'
          ctx.fillRect(sx + Math.round(sway * 0.5), sy - Math.round(7 * zoom), Math.max(1, dot - 1), dot)
        }
      }

      if (!reduced) drawPetals(ctx, petals)

      /* DOM hotspots track the camera (no React re-render). */
      positionHotspots()

      /* Debug/e2e hook — imperative dataset, no React render */
      const dataset = `${state.phase}|${state.hoverId ?? ''}|${camera.x},${camera.y},${camera.zoom.toFixed(3)}`
      if (dataset !== lastDataset) {
        lastDataset = dataset
        const [state_, hover, cam] = dataset.split('|')
        canvas.dataset.state = state_
        canvas.dataset.hover = hover
        canvas.dataset.camera = cam
      }

      frame = requestAnimationFrame(render)
    }

    frame = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full overflow-hidden bg-[#96c77e]"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Illustrated Hoshimura village: a peaceful Japanese countryside with six buildings, cherry trees, a river and mountains. Select a building to open its portfolio section."
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Keyboard/touch hotspots — positioned imperatively to follow the camera. */}
      {villageLocations.map((location) => (
        <button
          key={location.id}
          ref={(el) => {
            if (el) btnRefs.current.set(location.id, el)
            else btnRefs.current.delete(location.id)
          }}
          type="button"
          data-building={location.id}
          aria-label={`Visit ${location.name} — open the ${location.section} section`}
          className="group absolute left-0 top-0 z-10 cursor-pointer rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          style={{ visibility: 'hidden' }}
          onClick={() => cbRef.current.onSelect(location.id)}
          onPointerEnter={() => cbRef.current.onHover(location.id)}
          onPointerLeave={() => cbRef.current.onHover(null)}
          onFocus={() => cbRef.current.onHover(location.id)}
          onBlur={() => cbRef.current.onHover(null)}
        >
          <span
            className={`panel-pixel pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap bg-paper px-2 py-1 text-[11px] text-ink transition-opacity ${
              hoverId === location.id ? 'opacity-100' : 'opacity-0'
            } group-focus-visible:opacity-100`}
          >
            {location.name}
          </span>
        </button>
      ))}
    </div>
  )
}
