import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import {
  FLIGHT_MS,
  ISO,
  isoOffset,
  lerpVantage,
  vantageFor,
  type Vantage,
} from '../interaction/cameraTransitions'
import {
  beginDrag,
  cancelDrag,
  controlsEnabled,
  createOrbitState,
  dragMove,
  endDrag,
  idleEngaged,
  manualYaw,
  nextIdleYaw,
  noteInteraction,
  notePhaseChange,
} from '../interaction/orbitControl'
import { useReducedMotion } from '../../state/useReducedMotion'

/**
 * The isometric camera rig.
 *
 * One fixed-angle orthographic camera; vantages come from the pure
 * cameraTransitions module. Flights are driven in useFrame (no React
 * rerenders per frame) and fire the SAME arrive/returnEnd callbacks the
 * navigation state machine expects:
 *
 *   overview → transitioning → contentOpen → returning → overview
 *
 * Effects only RECORD the desired vantage; all camera mutation happens
 * inside the frame loop (store state is read there, never during
 * render). Resize mid-flight retargets the destination; reduced motion
 * snaps.
 *
 * On top of the scripted vantage, ONE controller owns every orbit
 * offset (Phase 3.7 correction): the `orbitControl` state machine.
 * Passive cursor movement never moves the camera — the pointer only
 * restarts the idle delay so projected hotspots settle under a waiting
 * cursor. Manual drag (pointerdown on the empty canvas, pointer
 * capture, ≥4 px) rotates yaw freely and pitch within ±10°; release
 * keeps the angle. Automatic idle orbit then resumes after 10 s of
 * inactivity. Both pause during flights, panels and reduced motion,
 * and the idle orbit also pauses in a hidden tab.
 *
 * Total camera offset = manualYaw(idleYaw + dragYaw), dragPitch — the
 * single source of truth, applied through `isoOffset({ ...ISO, orbit })`
 * in the frame loop. `data-orbit = "yaw,pitch"` on the canvas is the
 * e2e/unit hook.
 */

export interface VillageCameraProps {
  phase: string
  selectedId: string | null
  onArrive: () => void
  onReturnEnd: () => void
  /** Shared ref to the <canvas> element for debug/e2e dataset hooks. */
  canvasRef: RefObject<HTMLCanvasElement | null>
}

interface Flight {
  from: Vantage
  to: Vantage
  start: number
  kind: 'arrive' | 'return'
}

/** A vantage to apply once on the next frame (snap / initial hold). */
interface Pending {
  v: Vantage
  fire?: 'arrive' | 'return'
}

export function VillageCamera({
  phase,
  selectedId,
  onArrive,
  onReturnEnd,
  canvasRef,
}: VillageCameraProps) {
  const size = useThree((s) => s.size)

  const flightRef = useRef<Flight | null>(null)
  const pendingRef = useRef<Pending | null>(null)
  const currentRef = useRef<Vantage | null>(null)
  // Latest callbacks without re-triggering flights via effect deps.
  const cbRef = useRef({ onArrive, onReturnEnd })
  useEffect(() => {
    cbRef.current = { onArrive, onReturnEnd }
  })

  const viewport = useMemo(() => ({ w: size.width, h: size.height }), [size.width, size.height])

  /* Record the desired vantage whenever phase/selection/viewport change. */
  const focusKey =
    (phase === 'transitioning' || phase === 'contentOpen') && selectedId ? selectedId : 'overview'
  const reduced = useReducedMotion()

  useEffect(() => {
    const to = vantageFor(focusKey, viewport)

    if (phase === 'transitioning' || phase === 'returning') {
      const kind = phase === 'transitioning' ? 'arrive' : 'return'
      if (reduced) {
        flightRef.current = null
        pendingRef.current = { v: to, fire: kind }
        return
      }
      // Start (or retarget on resize) the flight from where we are now.
      flightRef.current = {
        from: currentRef.current ?? to,
        to,
        start: performance.now(),
        kind,
      }
      return
    }

    // overview / contentOpen — hold the vantage (resize re-fits).
    flightRef.current = null
    pendingRef.current = { v: to }
  }, [focusKey, phase, viewport, reduced])

  /* ---- One camera controller: idle orbit + manual drag refs ---- */
  const controlRef = useRef(createOrbitState())
  /** Reusable ISO view + orbit, mutated in place every frame (no alloc). */
  const viewRef = useRef({ ...ISO, orbit: { yaw: 0, pitch: 0 } })
  const phaseRef = useRef(phase)
  useEffect(() => {
    phaseRef.current = phase
  })

  /* Mount grace: the idle orbit starts IDLE_RESUME_MS after the scene
     mounts (not on the very first frame), so a fresh page holds still
     while the visitor's eye lands — and every load-time hotspot click
     finds a float-stable target. */
  useEffect(() => {
    controlRef.current.lastInteract = performance.now()
  }, [])

  /* Any explicit interaction (mouse/touch button press, key press)
     restarts the idle-resume window: the idle orbit pauses and, once
     idle resumes, never started because of a passive cursor move.
     Passive pointer movement changes nothing. */
  useEffect(() => {
    const onDown = () => noteInteraction(controlRef.current, performance.now())
    const onKey = () => noteInteraction(controlRef.current, performance.now())
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('keydown', onKey, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  /* Leaving the overview (flight/panel) cancels any drag and restarts
     the idle delay, so returning never spins instantly. The camera
     itself is scripted by the vantage flight — no orbit state is
     reset, and a manual angle is never thrown away. */
  useEffect(() => {
    if (phase !== 'overview') {
      notePhaseChange(controlRef.current, performance.now())
    }
  }, [phase])

  /* ---- Manual drag: press on the EMPTY canvas only ----
     Listeners live on the window but require e.target === canvas, so
     hotspot buttons, HUD and content panels can never rotate the view.
     Pointer capture keeps the drag alive when the pointer leaves the
     canvas; touch works the same way (no fine-pointer requirement). */
  useEffect(() => {
    const st = controlRef.current
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const el = canvasRef.current
      if (!el || e.target !== el) return
      if (!controlsEnabled(phaseRef.current === 'overview', reduced)) return
      if (!beginDrag(st, e.clientX, e.clientY, e.pointerId)) return
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* capture is best-effort (e.g. pointer already released) */
      }
    }
    const onDragMove = (e: PointerEvent) => {
      if (st.pointerId !== e.pointerId) return
      dragMove(st, e.clientX, e.clientY)
    }
    const release = (e: PointerEvent, abort: boolean) => {
      if (st.pointerId !== e.pointerId) return
      const el = canvasRef.current
      if (el) {
        try {
          el.releasePointerCapture(e.pointerId)
        } catch {
          /* already released */
        }
      }
      if (abort) cancelDrag(st, performance.now())
      else endDrag(st, performance.now())
    }
    const onUp = (e: PointerEvent) => release(e, false)
    const onCancel = (e: PointerEvent) => release(e, true)
    const onBlur = () => cancelDrag(st, performance.now())
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onDragMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onDragMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('blur', onBlur)
    }
  }, [reduced, canvasRef])

  /* Drive camera mutation in the frame loop — zero React rerenders. */
  useFrame((state, delta) => {
    const camera = state.camera as THREE.OrthographicCamera

    /* One controller owns every orbit offset: idle yaw + drag yaw and
       drag pitch. Passive hover has no say in the camera anymore.
       Idle: yaw only, 120 s/rev, frame-rate independent (dt clamped),
       off during flights/panels/reduced motion, in a hidden tab, and
       for 10 s after any manual interaction or phase change. */
    const ctl = controlRef.current
    const visible = document.visibilityState === 'visible'
    ctl.idleYaw = nextIdleYaw(
      ctl.idleYaw,
      delta,
      idleEngaged(ctl, phaseRef.current === 'overview', reduced, performance.now(), visible),
    )

    const view = viewRef.current
    view.orbit.yaw = manualYaw(ctl)
    view.orbit.pitch = ctl.dragPitch

    const apply = (v: Vantage) => {
      const off = isoOffset(view)
      camera.position.set(v.target.x + off.x, v.target.y + off.y, v.target.z + off.z)
      camera.lookAt(v.target.x, v.target.y, v.target.z)
      camera.zoom = v.zoom
      camera.updateProjectionMatrix()
      currentRef.current = v
      const el = canvasRef.current
      if (el) {
        const cam = `${v.target.x.toFixed(2)},${v.target.y.toFixed(2)},${v.zoom.toFixed(2)}`
        if (el.dataset.camera !== cam) el.dataset.camera = cam
        // Idle + drag layers — the single camera-control e2e hook.
        const orb = `${manualYaw(ctl).toFixed(2)},${ctl.dragPitch.toFixed(2)}`
        if (el.dataset.orbit !== orb) el.dataset.orbit = orb
      }
    }

    const pending = pendingRef.current
    if (pending) {
      pendingRef.current = null
      apply(pending.v)
      if (pending.fire === 'arrive') cbRef.current.onArrive()
      else if (pending.fire === 'return') cbRef.current.onReturnEnd()
      return
    }

    const flight = flightRef.current
    if (flight) {
      const t = Math.min(1, (performance.now() - flight.start) / FLIGHT_MS)
      apply(lerpVantage(flight.from, flight.to, t))
      if (t >= 1) {
        flightRef.current = null
        if (flight.kind === 'arrive') cbRef.current.onArrive()
        else cbRef.current.onReturnEnd()
      }
      return
    }

    // Idle hold: keep applying the held vantage so the damped orbit
    // stays live frame-by-frame (dataset writes are deduped above).
    if (currentRef.current) apply(currentRef.current)
  })

  return null
}
