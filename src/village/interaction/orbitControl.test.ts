import { describe, expect, it } from 'vitest'
import {
  DRAG_PITCH_LIMIT_DEG,
  DRAG_THRESHOLD_PX,
  IDLE_RESUME_MS,
  IDLE_YAW_DEG_PER_S,
  ORBIT_PERIOD_S,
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
} from './orbitControl'

/**
 * Contract for the Phase 4 camera controls:
 *  - idle orbit: one revolution per ORBIT_PERIOD_S (90–150 s), yaw
 *    only, frame-rate independent, engaged from mount in the overview,
 *    disabled by reduced motion / flights / panels, resuming 10 s
 *    (8–12 s budget) after any interaction or phase change,
 *  - click (press without crossing the threshold) pauses the orbit
 *    WITHOUT moving the view and resumes after the same 10 s delay,
 *  - drag: ≥4 px arms it, yaw unbounded, pitch clamped ±10°,
 *    release keeps the angle,
 *  - controls are impossible outside the overview / under reduced
 *    motion (hotspot, HUD and panel clicks never reach this machine —
 *    it is only fed by pointerdown whose target IS the canvas),
 *  - the idle orbit is off in a hidden tab.
 */

describe('idle orbit', () => {
  it('completes one revolution in 120 s (inside the 90–150 s budget)', () => {
    expect(ORBIT_PERIOD_S).toBeGreaterThanOrEqual(90)
    expect(ORBIT_PERIOD_S).toBeLessThanOrEqual(150)
    expect(IDLE_YAW_DEG_PER_S * ORBIT_PERIOD_S).toBeCloseTo(360, 6)
  })

  it('is frame-rate independent: any step cadence sums to the same yaw', () => {
    let coarse = 0
    for (let t = 0; t < 30; t += 0.5) coarse = nextIdleYaw(coarse, 0.5, true)
    let fine = 0
    for (let t = 0; t < 30; t += 0.1) fine = nextIdleYaw(fine, 0.1, true)
    expect(fine).toBeCloseTo(coarse, 6)
    expect(coarse).toBeCloseTo(30 * IDLE_YAW_DEG_PER_S, 6)
  })

  it('clamps a huge dt (hidden tab) so the view never jumps', () => {
    const y = nextIdleYaw(0, 60, true)
    expect(y).toBeLessThanOrEqual(0.5 * IDLE_YAW_DEG_PER_S + 1e-9)
    expect(nextIdleYaw(10, -5, true)).toBe(10) // negative clock guard
  })

  it('does not advance while disengaged', () => {
    expect(nextIdleYaw(42, 1, false)).toBe(42)
  })

  it('is engaged from mount in the overview', () => {
    const st = createOrbitState(0)
    expect(idleEngaged(st, true, false, 0)).toBe(true)
  })

  it('is disabled by reduced motion, outside the overview and in a hidden tab', () => {
    const st = createOrbitState(0)
    expect(idleEngaged(st, true, true, 0)).toBe(false)
    expect(idleEngaged(st, false, false, 0)).toBe(false)
    expect(idleEngaged(st, true, false, 0, false)).toBe(false)
    expect(idleEngaged(st, true, false, 20_000, false)).toBe(false)
  })

  it('adds yaw only — never pitch', () => {
    const st = createOrbitState(0)
    st.idleYaw = 123
    expect(manualYaw(st)).toBe(123)
    expect(st.dragPitch).toBe(0)
  })
})

describe('click pauses the orbit without moving the view', () => {
  it('a press that never crosses the threshold pauses the orbit', () => {
    const st = createOrbitState(0)
    st.idleYaw = 37 // whatever the view already accumulated
    expect(beginDrag(st, 100, 100, 1)).toBe(true)
    expect(dragMove(st, 102, 101)).toBe(false) // under the 4 px threshold
    expect(endDrag(st, 1000)).toBe('click')
    expect(st.mode).toBe('idle')
    expect(st.idleYaw).toBe(37) // view preserved
    expect(idleEngaged(st, true, false, 2000)).toBe(false)
  })

  it('the orbit resumes by itself after the inactivity window', () => {
    const st = createOrbitState(0)
    beginDrag(st, 0, 0, 1)
    endDrag(st, 5_000)
    expect(st.mode).toBe('idle')
    expect(idleEngaged(st, true, false, 5_000)).toBe(false)
    expect(idleEngaged(st, true, false, 5_000 + IDLE_RESUME_MS)).toBe(true)
  })

  it('threshold is at least 4 px of travel', () => {
    expect(DRAG_THRESHOLD_PX).toBeGreaterThanOrEqual(4)
  })

  it('any interaction (noteInteraction) restarts the idle delay', () => {
    const st = createOrbitState(0)
    expect(idleEngaged(st, true, false, 0)).toBe(true)
    noteInteraction(st, 1_000)
    expect(idleEngaged(st, true, false, 1_000)).toBe(false)
    expect(idleEngaged(st, true, false, 1_000 + IDLE_RESUME_MS)).toBe(true)
  })
})

describe('manual drag', () => {
  it('arms only past the threshold and maps dx to yaw', () => {
    const st = createOrbitState(0)
    beginDrag(st, 100, 100, 1)
    expect(dragMove(st, 103, 100)).toBe(false) // 3 px — still a press
    expect(st.dragYaw).toBe(0)
    expect(dragMove(st, 160, 100)).toBe(true) // 60 px — now dragging
    expect(st.mode).toBe('dragging')
    expect(st.dragYaw).toBeGreaterThan(0)
    const before = st.dragYaw
    dragMove(st, 140, 100) // dragging back left reverses yaw
    expect(st.dragYaw).toBeLessThan(before)
  })

  it('clamps pitch to ±10° however far the pointer travels', () => {
    const st = createOrbitState(0)
    beginDrag(st, 0, 0, 1)
    dragMove(st, 10, 10)
    dragMove(st, 10, 5000)
    expect(st.dragPitch).toBe(DRAG_PITCH_LIMIT_DEG)
    dragMove(st, 10, -5000)
    expect(st.dragPitch).toBe(-DRAG_PITCH_LIMIT_DEG)
    expect(DRAG_PITCH_LIMIT_DEG).toBeLessThanOrEqual(10)
  })

  it('release keeps the angle and restarts the idle delay', () => {
    const st = createOrbitState(0)
    beginDrag(st, 0, 0, 1)
    dragMove(st, 80, 30)
    const yaw = st.dragYaw
    const pitch = st.dragPitch
    expect(endDrag(st, 5_000)).toBe('drag')
    expect(st.mode).toBe('idle')
    expect(st.dragYaw).toBe(yaw) // kept, not eased back
    expect(st.dragPitch).toBe(pitch)
    expect(idleEngaged(st, true, false, 5_000)).toBe(false)
    expect(idleEngaged(st, true, false, 5_000 + IDLE_RESUME_MS)).toBe(true)
  })

  it('resume delay sits inside the 8–12 s budget', () => {
    expect(IDLE_RESUME_MS).toBeGreaterThanOrEqual(8_000)
    expect(IDLE_RESUME_MS).toBeLessThanOrEqual(12_000)
  })

  it('a second pointer cannot steal the capture', () => {
    const st = createOrbitState(0)
    expect(beginDrag(st, 0, 0, 1)).toBe(true)
    expect(beginDrag(st, 50, 50, 2)).toBe(false)
    expect(st.pointerId).toBe(1)
  })

  it('cancel (pointer loss / blur) drops the drag but keeps angles', () => {
    const st = createOrbitState(0)
    beginDrag(st, 0, 0, 1)
    dragMove(st, 90, 40)
    const yaw = st.dragYaw
    cancelDrag(st, 900)
    expect(st.mode).toBe('idle')
    expect(st.pointerId).toBeNull()
    expect(st.dragYaw).toBe(yaw)
  })
})

describe('phase changes', () => {
  it('leaving the overview cancels any drag and restarts the delay', () => {
    const st = createOrbitState(0)
    beginDrag(st, 0, 0, 1)
    dragMove(st, 90, 0)
    notePhaseChange(st, 20_000)
    expect(st.mode).toBe('idle')
    expect(idleEngaged(st, true, false, 20_000)).toBe(false)
    expect(idleEngaged(st, true, false, 20_000 + IDLE_RESUME_MS)).toBe(true)
  })

  it('controls are refused outside the overview / under reduced motion', () => {
    expect(controlsEnabled(true, false)).toBe(true)
    expect(controlsEnabled(false, false)).toBe(false)
    expect(controlsEnabled(true, true)).toBe(false)
  })
  it('presses outside the overview are never begun by the caller', () => {
    // The VillageCamera listener guards with controlsEnabled before
    // beginDrag — modelled here: with controls disabled the machine
    // must stay untouched.
    const st = createOrbitState(0)
    if (controlsEnabled(false, false)) beginDrag(st, 0, 0, 1)
    expect(st.mode).toBe('idle')
    expect(st.pointerId).toBeNull()
    expect(manualYaw(st)).toBe(0)
  })
})
