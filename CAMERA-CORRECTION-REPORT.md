# Camera Interaction Correction — Report

Passive pointer parallax is removed. One camera controller (the
`orbitControl` state machine in `VillageCamera`) now owns the idle
auto-orbit, manual drag and resume-delay rules.

## Passive mouse parallax logic removed

- `src/village/interaction/pointerParallax.ts` and its test are deleted.
  No window `pointermove` listener feeds yaw/pitch anymore; cursor
  position never reaches the camera math.
- `canvas.dataset.parallax` is gone (the obsolete hover hook was
  removed from the `apply()` frame-loop writes).
- No code path may move the camera because the cursor moved.

## Manual click-and-drag rotation preserved

- `src/village/interaction/orbitControl.ts`: press on the empty
  canvas arms a drag (≥4 px threshold); dx → yaw (unbounded),
  dy → pitch (clamped ±10°); pointer capture, pointercancel and
  release handled; release keeps the angle, never eases it back.
- Only presses whose target is the canvas reach the drag machine, so
  hotspot clicks, HUD clicks and panel clicks never rotate.
- Vertical drag adjusts elevation within ±10°; horizontal drag
  rotates around the village.

## Automatic idle camera orbit

- Idle yaw advances at 3°/s — one revolution per 120 s (inside the
  90–150 s budget), frame-rate independent (dt clamped), yaw only
  (pitch/zoom never change by the orbit), same isometric elevation.
- Pauses immediately when a drag starts; pauses during building
  transitions and while a content panel is open; off under
  `prefers-reduced-motion` and while the tab is hidden.
- Resumes only after 10 s (8–12 s budget) of inactivity following a
  manual interaction (drag release, plain click, any window
  pointerdown, any keydown via `noteInteraction`).
- The overview zoom is now fitted over the full revolution and the
  drag pitch limits (`fitOrbitSafeZoom`), so all major buildings
  stay visible during rotation (see §files).

## Camera state management

Single authoritative controller: `VillageCamera` frame loop reads
`orbitControl` state (`idleYaw + dragYaw` for yaw, `dragPitch` for
pitch). Modes: `idle` | `pressing` | `dragging`. No competing
parallax controller remains; no reset on drag end.

## Files changed

- Deleted: `src/village/interaction/pointerParallax.ts`,
  `src/village/interaction/pointerParallax.test.ts`
- `src/village/interaction/orbitControl.ts` — modes simplified
  (`'paused'` removed), click = interaction not toggle,
  `noteInteraction`, `idleEngaged` gains a `visible` gate.
- `src/village/interaction/cameraTransitions.ts` — orbit-safe zoom
  over full yaw sweep + drag pitch limits; projection extent uses
  absolute cos/sin (yaw beyond ±90° no longer collapses the fit).
- `src/village/scene/VillageCamera.tsx` — hover layer, pointer
  normalise/mapping and `data-parallax` writes removed; passive
  pointermove settling removed (cursor movement is not an
  interaction); window `pointerdown` (any) + `keydown` record the
  idle pause window.
- `src/village/interaction/cameraTransitions.test.ts`,
  `src/village/interaction/orbitControl.test.ts` — updated.
- `e2e/phase33.spec.ts` — rewritten: lazy bundle, passive pointer
  never moves the camera, no `data-parallax`, drag-does-not-select,
  reduced motion/touch.
- `e2e/phase34.spec.ts` — rewritten: horizontal drag rotates, vertical
  drag clamps pitch ±10°, target/zoom fixed during drag.
- `e2e/phase4.spec.ts` — click now pauses then auto-resumes;
  welcome-overlay test pauses via an empty-canvas click first;
  `emptyCanvasPoint` scans a grid (the old candidate list found no
  empty point after the zoom change).
- `src/village/buildings/BuildingDetails.tsx` — comment only.

## Test results

| Gate | Command | Result |
|---|---|---|
| Types | `npx tsc -b --pretty false` | clean |
| Lint | `npx oxlint src e2e` | 0 warnings, 0 errors |
| Unit | `npx vitest run` | 21 files, 190 tests passed |
| E2E | `npx playwright test` | 99 passed, 1 skipped, 0 failed (exit 0, 6.4 m) |

New/updated unit coverage: `orbitControl` (click = interaction,
auto-resume after 10 s, hidden-tab gate, noteInteraction),
`cameraTransitions` (orbit-safe zoom over full revolution + drag
pitch limit), `orbitControl` drag contract (unchanged).

## Browser verification (screenshots)

Directory: `/tmp/opencode/phase36/`
- `22-camera-neutral.png` — overview, no pointer input
- `23-camera-idle-12s.png` — idle orbit running, camera target/zoom fixed
- `24-camera-dragged.png` — after a rightward drag (yaw ≈ +49°, pitch ≈ +2.8°, held on release)

Manual checks: cursor sweep changes nothing; drag rotates and release holds; idle resumes after the 8–12 s window; reduced motion freezes both.
