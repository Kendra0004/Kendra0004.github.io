/**
 * Idle auto-orbit + manual drag for the overview camera (Phase 4).
 *
 * Pure, allocation-free state machine — the R3F frame loop and the
 * canvas pointer listeners are the only impure parts (VillageCamera).
 *
 * Behaviour contract:
 *  - IDLE: while the overview is held (no flight, no panel) and motion
 *    is allowed, yaw advances at IDLE_YAW_DEG_PER_S — one revolution
 *    per ORBIT_PERIOD_S seconds (120 s, inside the 90–150 s budget),
 *    frame-rate independent (dt is clamped so a hidden tab never causes
 *    a jump). Elevation and zoom never change.
 *  - MANUAL DRAG: a pointer press on the empty canvas becomes a drag
 *    once it travels ≥ DRAG_THRESHOLD_PX (a plain click never rotates).
 *    Drag maps dx → yaw (unbounded) and dy → pitch (clamped to
 *    ±DRAG_PITCH_LIMIT_DEG). Releasing keeps the angle: nothing eases
 *    back, only the idle timer restarts (IDLE_RESUME_MS, 10 s — inside
 *    the 8–12 s window).
 *  - CLICK: a press+release without crossing the threshold restarts
 *    the idle resume window without moving the view.
 *  - Passive pointer movement is NOT camera input and NOT an
 *    interaction: it changes nothing.
 *  - Any window pointerdown (mouse or touch) or keydown restarts the
 *    idle resume window via `noteInteraction`.
 *  - Hotspots, HUD and content panels live OUTSIDE the canvas, so
 *    their clicks never reach this state machine.
 *  - Reduced motion or leaving the overview disables everything
 *    (idle and drag); returning to the overview restarts the idle
 *    delay, never an instant spin.
 */

/** Seconds for one full idle revolution (budget: 90–150 s). */
export const ORBIT_PERIOD_S = 120

/** Idle yaw speed, degrees per second. */
export const IDLE_YAW_DEG_PER_S = 360 / ORBIT_PERIOD_S

/** Manual interaction → idle orbit resumes after this (8–12 s budget). */
export const IDLE_RESUME_MS = 10_000

/** Pointer travel in px before a press counts as a drag. */
export const DRAG_THRESHOLD_PX = 4

/** Drag pitch bound in degrees (yaw stays unbounded). */
export const DRAG_PITCH_LIMIT_DEG = 10

/** Degrees of yaw per px of horizontal travel. */
export const DRAG_YAW_DEG_PER_PX = 0.14

/** Degrees of pitch per px of vertical travel. */
export const DRAG_PITCH_DEG_PER_PX = 0.07

/** dt clamp (s): a hidden tab must not teleport the orbit on resume. */
export const IDLE_MAX_DT_S = 0.5

export type OrbitMode = 'idle' | 'pressing' | 'dragging'

export interface OrbitControlState {
  /** Interaction mode — idle orbit only runs in 'idle'. */
  mode: OrbitMode
  /** Accumulated idle rotation in degrees (never reset by interaction). */
  idleYaw: number
  /** Yaw offset added by dragging (kept after release). */
  dragYaw: number
  /** Pitch offset added by dragging, clamped to ±DRAG_PITCH_LIMIT_DEG. */
  dragPitch: number
  /** Timestamp of the last manual interaction / phase reset (ms). */
  lastInteract: number
  /** Pointer currently captured, or null. */
  pointerId: number | null
  startX: number
  startY: number
  lastX: number
  lastY: number
}

/**
 * Fresh state. `lastInteract` starts one resume-window in the past,
 * so a bare state is immediately idle-eligible — VillageCamera stamps
 * `lastInteract` at mount instead, holding the view still for
 * IDLE_RESUME_MS before the first drift.
 */
export function createOrbitState(now = 0): OrbitControlState {
  return {
    mode: 'idle',
    idleYaw: 0,
    dragYaw: 0,
    dragPitch: 0,
    lastInteract: now - IDLE_RESUME_MS,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  }
}

/** Are manual controls (drag) allowed right now? */
export function controlsEnabled(overview: boolean, reducedMotion: boolean): boolean {
  return overview && !reducedMotion
}

/**
 * Any user interaction (mouse button press, key press) restarts the
 * idle-resume window: the idle orbit pauses and, once idle resumes,
 * never started because of a passive cursor move.
 */
export function noteInteraction(state: OrbitControlState, now: number): void {
  state.lastInteract = now
}

/**
 * Is the idle orbit engaged this frame?
 * Only in the overview, only when motion is allowed and the tab is
 * visible, only when not pressing/dragging, and only once
 * IDLE_RESUME_MS has elapsed since the last interaction or phase change.
 */
export function idleEngaged(
  state: OrbitControlState,
  overview: boolean,
  reducedMotion: boolean,
  now: number,
  visible = true,
): boolean {
  if (state.mode !== 'idle') return false
  if (!overview || reducedMotion || !visible) return false
  return now - state.lastInteract >= IDLE_RESUME_MS
}

/** Advance the idle yaw (deg). Frame-rate independent, dt clamped. */
export function nextIdleYaw(current: number, dt: number, engaged: boolean): number {
  if (!engaged) return current
  const step = dt > IDLE_MAX_DT_S ? IDLE_MAX_DT_S : dt > 0 ? dt : 0
  return current + step * IDLE_YAW_DEG_PER_S
}

/** A pointer went down on the empty canvas. Returns false if ignored. */
export function beginDrag(
  state: OrbitControlState,
  x: number,
  y: number,
  pointerId: number,
): boolean {
  if (state.pointerId !== null) return false // one capture at a time
  state.mode = 'pressing'
  state.pointerId = pointerId
  state.startX = x
  state.startY = y
  state.lastX = x
  state.lastY = y
  return true
}

/**
 * Pointer moved. Under the threshold → still a press (no rotation).
 * Past it → dragging: dx drives yaw, dy drives pitch (bounded).
 * Returns true while the state is a live drag.
 */
export function dragMove(state: OrbitControlState, x: number, y: number): boolean {
  if (state.mode !== 'pressing' && state.mode !== 'dragging') return false
  if (state.mode === 'pressing') {
    const dx0 = x - state.startX
    const dy0 = y - state.startY
    if (dx0 * dx0 + dy0 * dy0 < DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) return false
    state.mode = 'dragging'
  }
  const dx = x - state.lastX
  const dy = y - state.lastY
  state.lastX = x
  state.lastY = y
  state.dragYaw += dx * DRAG_YAW_DEG_PER_PX
  const pitch = state.dragPitch + dy * DRAG_PITCH_DEG_PER_PX
  state.dragPitch =
    pitch < -DRAG_PITCH_LIMIT_DEG ? -DRAG_PITCH_LIMIT_DEG : pitch > DRAG_PITCH_LIMIT_DEG ? DRAG_PITCH_LIMIT_DEG : pitch
  return true
}

/**
 * Pointer released.
 *  - 'click' — press never crossed the threshold: restart the idle
 *    resume delay, the view (idleYaw/dragYaw/dragPitch) is untouched.
 *  - 'drag'  — a real drag ended: angles kept, idle timer restarts.
 *  - null    — nothing was in progress.
 */
export function endDrag(state: OrbitControlState, now: number): 'click' | 'drag' | null {
  if (state.mode === 'pressing' || state.mode === 'dragging') {
    const kind = state.mode === 'dragging' ? 'drag' : 'click'
    state.mode = 'idle'
    state.lastInteract = now
    state.pointerId = null
    return kind
  }
  return null
}

/** Abort any press/drag (pointer cancel, phase change, blur). */
export function cancelDrag(state: OrbitControlState, now: number): void {
  if (state.mode === 'pressing' || state.mode === 'dragging') {
    state.mode = 'idle'
    state.lastInteract = now
    state.pointerId = null
  }
}

/** The phase left the overview: stop drag, restart the idle delay. */
export function notePhaseChange(state: OrbitControlState, now: number): void {
  cancelDrag(state, now)
  state.lastInteract = now
}

/** Total yaw/pitch the manual layers contribute (for data-orbit). */
export function manualYaw(state: OrbitControlState): number {
  return state.idleYaw + state.dragYaw
}
