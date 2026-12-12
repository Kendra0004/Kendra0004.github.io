import { useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Canvas } from '@react-three/fiber'
import { VillageScene } from '../scene/VillageScene'
import {
  RABBIT_SPOTS,
  birdCountForSeason,
  isSmallScreen,
  selectWalkerRoutes,
} from '../scene/villagerRoutes'
import { SeasonContext } from '../season/seasonHooks'
import { villageLocations } from '../locations'
import { detectWebGL } from '../render/webgl'
import { useReducedMotion } from '../../state/useReducedMotion'

/**
 * The active village renderer: a full-viewport React Three Fiber
 * canvas hosting the isometric 3D prototype.
 *
 * Contract parity with the retired 2D canvas (so the navigation state
 * machine, e2e suite and a11y story stay identical):
 *   - role="img" + descriptive aria-label on the canvas element,
 *   - data-state / data-hover / data-camera debug hooks,
 *   - real DOM hotspot buttons (data-building) for keyboard/touch,
 *   - graceful static fallback when WebGL is unavailable.
 */

const ARIA_LABEL =
  'Illustrated Hoshimura village: a peaceful Japanese countryside with six buildings, cherry trees, a river and mountains. Select a building to open its portfolio section.'

export interface VillageCanvas3DProps {
  phase: string
  selectedId: string | null
  hoverId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  onArrive: () => void
  onReturnEnd: () => void
  /** Mini games (optional — standalone renders default to off). */
  festivalOn?: boolean
}

export function VillageCanvas3D(props: VillageCanvas3DProps) {
  const [webgl] = useState(detectWebGL)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const btnRefs = useRef(new Map<string, HTMLButtonElement>())

  const { phase, hoverId } = props

  /* Current season (context optional: jsdom fallback renders this
     without a provider) for the seasonal bird counts. */
  const seasonCtx = useContext(SeasonContext)
  const season = seasonCtx?.target ?? 'winter'
  /* The festival's night hides the birds (and no bird count is
     reported on the canvas while night is on). */
  const reduced = useReducedMotion()
  const night = (props.festivalOn ?? false) && !reduced
  const animalCount = RABBIT_SPOTS.length + 1 + (night ? 0 : birdCountForSeason(season))
  /* The boat and the walking villagers are hidden during festival
     night, so their dataset counts drop to 0. */
  const boatVisible = !night
  const walkerCount = boatVisible ? selectWalkerRoutes(isSmallScreen()).length : 0

  /* Debug/e2e dataset hooks — layout effect so the attributes flip in
     the SAME task as the commit that changes the phase (a passive
     effect could lag the panel DOM by a frame and expose an
     inconsistent intermediate state to observers). The life counts are
     static per mount (same selection the scene uses). */
  useLayoutEffect(() => {
    const el = canvasRef.current
    if (!el) return
    el.dataset.state = phase
    el.dataset.hover = hoverId ?? ''
    el.dataset.walkers = String(walkerCount)
    el.dataset.boat = String(boatVisible ? 1 : 0)
    el.dataset.animals = String(animalCount)
  }, [phase, hoverId, animalCount, walkerCount, boatVisible])

  if (!webgl) return <VillageFallback {...props} />

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#8fc47a]">
      <Canvas
        orthographic
        flat /* no tone mapping — authored palette stays exact */
        dpr={[1, 2]}
        shadows
        /* Drag-to-orbit owns the gesture on the canvas: no browser
           pan/zoom, no text selection mid-drag (Phase 4). */
        style={{ touchAction: 'none', userSelect: 'none' }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ near: 0.1, far: 1600, position: [46, 40, 46], zoom: 20 }}
        onCreated={({ gl }) => {
          const el = gl.domElement
          el.setAttribute('role', 'img')
          el.setAttribute('aria-label', ARIA_LABEL)
          el.dataset.state = phase
          el.dataset.hover = hoverId ?? ''
          // Life counts, written at creation (the mount layout effect
          // above can run before the canvas exists — onCreated is the
          // guaranteed-after hook). Same values, idempotent.
          el.dataset.walkers = String(walkerCount)
          el.dataset.boat = String(boatVisible ? 1 : 0)
          el.dataset.animals = String(animalCount)
          el.dataset.lanterns = '0'
          canvasRef.current = el
        }}
      >
        <VillageScene
          phase={props.phase}
          selectedId={props.selectedId}
          onSelect={props.onSelect}
          onArrive={props.onArrive}
          onReturnEnd={props.onReturnEnd}
          canvasRef={canvasRef}
          btnRefs={btnRefs}
          festivalOn={props.festivalOn ?? false}
        />
      </Canvas>

      {/* Keyboard/touch hotspots — real DOM buttons OUTSIDE the canvas
          (accessibility tree stays intact), positioned each frame by
          the HotspotProjector inside the scene. */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {villageLocations.map((location) => (
          <HotspotButton
            key={location.id}
            refMap={btnRefs}
            id={location.id}
            name={location.name}
            section={location.section}
            hovered={hoverId === location.id}
            onSelect={props.onSelect}
            onHover={props.onHover}
          />
        ))}
      </div>
    </div>
  )
}

function HotspotButton({
  refMap,
  id,
  name,
  section,
  hovered,
  onSelect,
  onHover,
}: {
  refMap: RefObject<Map<string, HTMLButtonElement>>
  id: string
  name: string
  section: string
  hovered: boolean
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}) {
  return (
    <button
      ref={(el) => {
        if (el) refMap.current.set(id, el)
        else refMap.current.delete(id)
      }}
      type="button"
      data-building={id}
      aria-label={`Visit ${name} — open the ${section} section`}
      className="group pointer-events-auto absolute left-0 top-0 flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
      onClick={() => onSelect(id)}
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
    >
      {/* Marker — a small pixel diamond on the building */}
      <span
        aria-hidden="true"
        className={`block h-3.5 w-3.5 rotate-45 border-2 border-ink bg-paper transition-transform group-hover:scale-125 group-focus-visible:scale-125 ${
          hovered ? 'scale-125 bg-[#f8c6d4]' : ''
        }`}
      />
      {/* Name label on hover/focus */}
      <span
        className={`panel-pixel absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap bg-paper px-2 py-1 text-[11px] text-ink transition-opacity ${
          hovered ? 'opacity-100' : 'opacity-0'
        } group-focus-visible:opacity-100`}
      >
        {name}
      </span>
    </button>
  )
}

/**
 * Useful fallback when WebGL is missing: a static, styled overview of
 * the village (sky + meadow bands) with the same accessible hotspot
 * buttons at their map positions, plus a note pointing at the Places
 * menu. Navigation still works end-to-end without 3D.
 */
function VillageFallback({ phase, hoverId, onSelect, onHover, onArrive, onReturnEnd }: VillageCanvas3DProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    el.dataset.state = phase
    el.dataset.hover = hoverId ?? ''
  }, [phase, hoverId])

  /* No camera to fly — "arrive" immediately after the transition phase
     renders, so the navigation state machine still completes and the
     portfolio content opens/closes exactly as in the 3D view. */
  useEffect(() => {
    if (phase === 'transitioning') {
      const t = window.setTimeout(onArrive, 350)
      return () => window.clearTimeout(t)
    }
    if (phase === 'returning') {
      const t = window.setTimeout(onReturnEnd, 350)
      return () => window.clearTimeout(t)
    }
  }, [phase, onArrive, onReturnEnd])

  return (
    <div
      ref={wrapperRef}
      role="img"
      aria-label={ARIA_LABEL}
      className="relative h-full w-full overflow-hidden"
      style={{
        background:
          'linear-gradient(#f0b7c7 0%, #f8d5cd 34%, #ffeeda 46%, #8fc47a 46.1%, #7fb86d 100%)',
      }}
    >
      <p className="absolute left-1/2 top-4 z-10 -translate-x-1/2 whitespace-nowrap bg-paper/95 px-3 py-2 text-xs text-ink-soft">
        3D view unavailable (WebGL off) — buildings remain selectable, or use{' '}
        <span className="font-semibold text-ink">Places</span>.
      </p>
      {villageLocations.map((location) => (
        <button
          key={location.id}
          type="button"
          data-building={location.id}
          aria-label={`Visit ${location.name} — open the ${location.section} section`}
          className="absolute z-10 flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          style={{
            left: `${(location.x / 1152) * 100}%`,
            top: `${46 + (location.y / 768) * 54}%`,
          }}
          onClick={() => onSelect(location.id)}
          onPointerEnter={() => onHover(location.id)}
          onPointerLeave={() => onHover(null)}
          onFocus={() => onHover(location.id)}
          onBlur={() => onHover(null)}
        >
          <span
            aria-hidden="true"
            className={`block h-3.5 w-3.5 rotate-45 border-2 border-ink bg-paper ${
              hoverId === location.id ? 'scale-125 bg-[#f8c6d4]' : ''
            }`}
          />
          <span
            className={`panel-pixel absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap bg-paper px-2 py-1 text-[11px] text-ink transition-opacity ${
              hoverId === location.id ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {location.name}
          </span>
        </button>
      ))}
      <span className="sr-only">Static overview; WebGL rendering is unavailable.</span>
    </div>
  )
}
