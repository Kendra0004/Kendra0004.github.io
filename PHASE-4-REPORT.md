# Phase 4 — Hoshimura Village Refinement: Final Report

Date: 2026-12-11 · Repo: `/home/limboofren/hoshimura` · Status: **complete — all gates green**

---

## 1. Summary

Phase 4 polished the R3F village into a living Japanese countryside without rebuilding the
site or touching the six portfolio GLBs:

- **Village Hall** rebuilt in Blender via MCP — a true landmark (12 × 4.2 footprint,
  6.57 m roof, wide porch, double doors, steps onto the path, garden).
- **Cherry tree** moved off My Home's roof — measured canopy gap ≥ 1.0 u from the house.
- **Sky/ground horizon** rewritten: diagnosis showed *no black gaps* — the real defect was
  flat mountain bands; now three seeded peak-silhouette ridges + a conifer tree-line,
  season-aware for all four seasons.
- **Village life**: 5 desktop / 3 mobile walking NPCs on disjoint path routes, 5 animals
  (2 rabbits, 1 cat, 2 circling birds), and a river boat pinging east of the bridge.
- **"Welcome to Hoshimura"** loading overlay — warm pink, blossoms, no fake percentage,
  shown exactly once per page load, WebGL-fallback aware.
- **Two cottages kept** and procedurally upgraded (timber frame, roof detail, chimney,
  facade-scaled openings) — zero GLB/bundle cost.
- **Camera**: explicit state machine — idle auto-orbit (120 s/rev, frame-rate independent),
  click-to-pause, manual drag with bounded pitch that keeps its angle on release, resume
  after 10 s, disabled during flights/panels/reduced-motion.
- Performance discipline shared throughout: shared geometry, delta-time animation,
  no per-frame allocations, hidden-tab pause (rAF), lazy loading preserved.

Verification: tsc, oxlint, vitest (185 tests), Playwright (86 passed, 0 failed across
desktop + Pixel 7), production build — all green. 21 screenshots captured and visually
inspected. This is the last implementation phase; no commits/tags/releases were made.

---

## 2. Village Hall — dimensions before/after

| | Before | After |
|---|---|---|
| Footprint (walls) | 9 × 3.6 u (32.4 u²) | **12 × 4.2 u (50.4 u²)** — >1.55× area |
| Wall height | 3.0 u | **3.9 u** (+ foundation 0.6 u) |
| Roof top (world y) | ~4.6 u | **6.57 u** (GLB measured) |
| GLB bbox | — | 13.86 × 6.63 × 6.92 u (x ±6.93, y −0.06…6.57, z −3.08…3.84) |
| Meshes / triangles / bytes | 15 / 1,634 / 136,096 | **17 / 2,710 / 216,604** |

Placement & geometry contract (`src/village/buildings/hallSpec.ts`, shared by the Blender
builder, the procedural fallback, and tests):

- Root `(0, 0, −18.2)`, entrance facing +z (south) — conventions preserved.
- Walls rect x −6…6, z −20.3…−16.1 — **never touches a path tile** (row 9 is z −15…−14).
- Covered porch x −3.35…3.35, z −16.2…**−15.0** (stops exactly on the path's north edge).
- Stone stair lands **on** path row 9, cols 34–37 (the one ground element allowed to touch
  the path); walkers are blocked from those tiles by test.
- ≥ 3 u clear gap to every neighbour (cottage-a, technology centre, library); no overlap.
- Hotspot anchor raised to `ANCHOR_Y 5.6` to track the new roofline; camera framing and
  the `?section=station` approach re-checked (screenshot `10b-village-hall-clean.png`).

Visual result: deep porch with posts, double doors with lanterns, ridge cap + roof edge
detail, stone steps, low garden fence with shrubs/flowers.

---

## 3. Cherry tree — before/after

- **Before**: the My Home cherry stood on the house — baseline screenshot
  `baseline/08-home-closeup.png` shows the pink canopy sitting **on the roof** (west gable
  intersection).
- **After**: `CHERRY_POSITION = [−10, 0, −5]` (`homeSpec.ts`), SE of the house on grass.
  With `CHERRY_CANOPY_REACH = 3.8` (blob centre ≤1.9 + radius 1.05 × scale 1.8), tests
  assert:
  - **≥ 1.0 u** visible canopy gap from the My Home GLB rect (x −23.91…−14.22,
    z −2.47…4.96),
  - **≥ 0.8 u** from cottage-a,
  - trunk on grass `'.'`, off every path and outside every building footprint.
- The decorative map sakura was also moved `tx:28,ty:13 → tx:30,14` so no sakura sits on
  a path or footprint.
- Verified visually: `11b-my-home-clean.png` vs `baseline/08-home-closeup.png` — canopy
  fully separated, grass visible between tree and house.

---

## 4. Sky/ground horizon — explanation

**Diagnosis first (no decorative mask):** baseline screenshots (`baseline/01…09`) were
inspected pixel-by-pixel. Findings:

- **No black gaps or flat band *holes* existed** at any tested angle — the ground/sky
  seam was continuous. The perceived "flat band" was the **mountain range itself**: a
  single flat-topped color strip with no silhouette variation, reading as a painted band
  rather than distant mountains.

**Fix (`Horizon.tsx` rewritten + `seasonConfig`):**

- Three **seeded peak-silhouette ridges** (near/mid/far) — deterministic per seed, jagged
  peaks, parallax-separated depth, drawn wide enough that no camera angle exposes an end.
- A **90-instance conifer tree-line** at the ridge base for scale/depth cueing.
- **Season-aware colors**: `ridgeNear/ridgeMid/ridgeFar` defined for Spring, Summer,
  Autumn, Winter in `seasonConfig.ts`, interpolated by the existing blend config, so the
  range recolors with the season (pink-hazed spring, blue summer, amber autumn,
  pale winter — see shots 12/13/14).
- Verified across all four seasons and at hover/pitch extremes (`02–07`, `12–14`): no
  gaps, no flat band, distinct layers at every angle.

---

## 5. Walking NPCs

- **Count**: 5 routes on desktop (`data-walkers="5"`), **3 on mobile** (Pixel 7 —
  `selectWalkerRoutes(isSmallScreen())`, `data-walkers="3"` confirmed in shot 16).
- **Routes** (`villagerRoutes.ts`): square loop, north-spine, river-bridge, hall-west,
  south-spine — **pairwise disjoint tile sets** (test: villagers can never collide),
  every tile is path/bridge, none crosses the hall stair zone.
- **Behaviour**: speeds 0.7–1.05 u/s (slow), end-of-route pauses 1,600–2,800 ms, loops
  close cleanly; no interaction, no follow-camera, no gameplay.
- **Implementation**: shared geometry + shared materials (no per-villager meshes),
  animation driven by delta time with a 0.1 s cap (tab-switch safe), runtime state kept
  in refs (no re-render per frame), **paused when the tab is hidden** (rAF stops), zero
  per-frame allocations in the frame loop.
- Tests: route path-conformance, disjointness, stair avoidance, speed/pause bounds,
  `stepWalker` math — all in `villagerRoutes.test.ts`.

---

## 6. Animals

- **5 total** (`data-animals="5"`): rabbits at (8, −13) and (−26, 4), a cat at
  (−12, −8), 2 birds circling at y 9.5–10.5.
- **Behaviour**: rabbits idle/hop/sit, cat sits with tail sway, birds circle slowly —
  subtle, no blocking of entrances/hotspots (placement tests: on grass, outside every
  building footprint; birds above roofs).
- State built once in an effect (ref-held), delta-time animated, shared materials.

---

## 7. Boat path

- Straight line `BOAT_LINE`: **x 5.5 → 25.5 at z 13.5** (river band z 12…16), i.e. the
  water **east of the bridge** (bridge = cols 33–37 → world x −3…1), so it can never
  intersect the bridge or either bank.
- Motion: **0.5 u/s easeInOutSine ping-pong** (slow, no user control), yaw damped with
  `1 − exp(−dt·2.2)` (turns smoothly, never snaps), plus gentle bob + roll + pitch.
- Frozen under reduced motion; visible from the overview (shots 02, 07, 12, 14);
  `data-boat="1"`.
- Test: the whole line lies on water tiles and strictly east of the bridge.

---

## 8. "Welcome to Hoshimura" loading screen

- Full-screen overlay mounted **at page level** (`VillagePage`), warm pink gradient,
  falling blossom petals (CSS, disabled under reduced motion), the village name —
  **no fake percentage, no fake progress**.
- Driven by real `useProgress` readiness; **700 ms minimum visible**, then 650 ms fade.
- **Safety rails**: 10 s hard timeout (never traps the user), 1,400 ms grace when no
  load starts at all (WebGL fallback path), graceful failure if a GLB errors.
- **Shown exactly once per page load** — opening/closing content panels never re-shows it
  (test + screenshot `09-panel-library.png` confirms count 0 while panel open).
- No blank-GLB gap: the overlay stays until the scene is ready; WebGL fallback preserved
  (existing smoke test still passes).

---

## 9. Cottage decisions (audit of the two procedural cottages)

| Building | Decision | Rationale |
|---|---|---|
| `cottage-a` (near My Home) | **Keep + upgrade** | Sits well in the west lane; was visually plain next to the new hall. Upgraded in place — timber frame, detailed `Roof detail` with ridge, stone chimney, framed door/windows sized by facade (`doorW = min(1.3, w·0.3)`, `winW = min(1.2, w·0.24)`), window sills. |
| `cottage-b` (south pair) | **Keep + upgrade** | Same upgrade kit; the south row reads as a coherent machiya pair with the post office. |

- **Not replaced by GLBs** — no `mcp-for-blender` install needed (already installed from
  earlier phases; connection verified, config untouched, documented `open_mainfile` GUI
  crash never triggered), no GLB size/triangle/bundle impact to report for these two
  (all-procedural: **+0 bytes** to the bundle).
- Rejected removal: both cottages anchor the west/south paths and give the six GLB
  destinations breathing room.

---

## 10. Blender MCP operations performed

Addon `blender_mcp.py` v2.3, port 9876, Blender 4.5.17 GUI with `hoshimura_master.blend`:

1. `get_addon_status` / `get_scene_info` — connection + scene verified at start.
2. Executed `assets/blender/buildings/build_village_hall.py` — built the new hall
   (17 meshes) at the spec footprint with origin/front +Z/ground conventions preserved.
3. **Saved the master first** (`save_as_mainfile` — safe; `open_mainfile` never used,
   avoiding the documented GUI crash), *then* exported the GLB (export joins meshes in
   memory, so saving first prevents object loss).
4. Copied the export to `src/village/assets/village_hall.glb` (216,604 bytes).
5. Visual render check of the hall (porch/doors/steps/garden) via MCP render-to-file
   under `/tmp/opencode/blender/`, inspected as an image.

No other GLB was modified; the six portfolio destinations are untouched.

---

## 11. Headless fallback operations

- `assets/blender/buildings/verify_glb.mjs` — headless GLB parse (three.js GLTFLoader):
  mesh/material counts, no leaked cameras/lights, ground contact (`min_y −0.06`),
  bbox, +Z front convention — **passed** for the new hall.
- `npm run build` — production build (rolldown) after every source edit batch.
- Playwright headless Chromium — full e2e suite (desktop 1280×720 + Pixel 7 412×915
  with touch), 86 passed / 8 skipped / 0 failed.
- Ad-hoc node probe scripts (idle-orbit timing, hit-testing, season state) run headless,
  then **deleted** (`.scratch_probe.mjs`, `.scratch_shots.mjs` — removed).

---

## 12. New GLB sizes / triangles

| GLB | Meshes | Triangles | Bytes | Dist |
|---|---|---|---|---|
| `village_hall.glb` **new** | 17 | **2,710** | **216,604** | `village_hall-DiVeXoSd.glb` 216.60 kB |
| `village_hall.glb` old | 15 | 1,634 | 136,096 | — |
| delta | +2 | +1,076 (+66%) | +80,508 (+59%) | lazy-loaded, separate chunk |
| other five GLBs | unchanged | unchanged | unchanged | unchanged |

17 materials, all shared palette (`MAT_timber`, `MAT_roof`, `MAT_stone`, …) — no new
texture atlas, no high-poly bloat (2.7k tris total).

---

## 13. Camera behavior

Explicit state machine (in `orbitControl.ts`, wired by `VillageCamera.tsx`):

| State | Behavior |
|---|---|
| **idle orbit** | Yaw only, **120 s/revolution** (3°/s), frame-rate independent (delta-time, dt capped 0.5 s), fixed elevation, no zoom. Engages **10 s after scene mount** (grace — fresh pages hold still so load-time hotspot clicks find stable targets) and 10 s after each interaction. Off during flights, panel open, and returning. |
| **manual drag** | Pointer-down on the **canvas only** (`target === canvas`) → 4 px threshold (below = click, above = drag). Yaw 0.14°/px, pitch 0.07°/px **bounded ±10°**, pointer capture, works with touch (no fine-pointer requirement). **Release keeps the angle**; idle resumes 10 s later. |
| **click (no drag)** | Toggles pause: click stops the orbit **preserving the current view**, click again resumes. |
| **flight / panel open** | Idle orbit fully off; parallax hover contract unchanged (`data-parallax` ±15–18° edge, <0.1° centre — phase33/34 tests untouched). |
| **reduced motion** | Idle **and** drag disabled (`data-orbit` stays `0.00,0.00`). |

- Hotspot buttons, HUD, and panel clicks **never rotate** the camera (they never reach
  the canvas listener; e2e-tested).
- Hover mousemove resets the idle timer (so Playwright's stability check before a click
  always sees a still view); hover swing is damped out of the parallax stability window.
- `touch-action: none; user-select: none` on the canvas — no text selection during drag.
- `data-orbit` dataset exposes `idleYaw,dragPitch` for tests.
- **Measured**: idle 2.96°/s = 120.0 s/rev exactly; mount grace holds ~10.4 s; drag
  47.22° → 70.41° yaw with pitch 2.80° (bounded); reduced-motion `0.00,0.00`.

---

## 14. Performance / bundle comparison

| Asset | Before | After | Δ |
|---|---|---|---|
| Entry `index` JS | 296.47 kB / 92.96 gz | 296.47 kB / 92.96 gz | **0** |
| `VillagePage` chunk | 1,087.91 kB / 289.58 gz | **1,105.70 kB / 295.28 gz** | +17.8 kB / **+5.7 gz** |
| CSS | 40.48 kB / 16.84 gz | 40.48 kB / 16.84 gz | 0 |
| `village_hall.glb` | 136.1 kB | 216.6 kB | +80.5 kB (lazy, on-demand) |
| Other five GLBs | — | — | 0 |

+5.7 kB gzip buys walkers + animals + boat + welcome screen + orbit control. Discipline
held: shared geometry/materials, delta-time animation, refs for runtime state (no
per-frame React renders), no per-frame allocations in frame loops, hidden-tab pause via
rAF, route/life state disposed on unmount, lazy loading + error boundaries intact.

---

## 15. Gate results

| Gate | Result |
|---|---|
| `tsc --noEmit` | **0 errors** |
| `oxlint src e2e` | **0 warnings / 0 errors** |
| `vitest run` | **17 files / 185 tests passed** (was 145 — +40 new; none weakened) |
| `playwright test` (both projects) | **86 passed, 8 skipped, 0 failed** (~5 min) |
| `npm run build` | **OK** (722 ms; chunks as in §14) |

New unit coverage: hall size/placement/path clearance/neighbour gaps, cherry separation
(gap ≥1.0/≥0.8, grass, off-paths), idle rotation math, click-stops-orbit, drag bounds,
release-keeps-angle, idle resume, hotspot/UI-click non-rotation, walker route
disjointness/stair avoidance/speeds, boat-on-water east of bridge, animal placement,
birds-above-roofs, welcome-screen timing state, plus 19 orbit state-machine tests.

New e2e (`e2e/phase4.spec.ts`, 8 tests × 2 projects): welcome shows once/fades/never
re-shows, idle drift (yaw only, hover + target/zoom untouched), click toggles orbit,
drag + release + idle resume, touch drag, hotspot click never rotates, village life
(walkers/boat/animals counts per device), reduced motion freezes everything.

---

## 16. Screenshot directory

- **Phase 4 (21 files)**: `/tmp/opencode/phase4/`
  `01-welcome` · `02-overview` · `03-idle-orbit-a` / `04-idle-orbit-b` (orbit drift) ·
  `05-after-drag` · `06-hover-west-cottages` · `07-hover-river-boat` ·
  `08-hotspot-hover` · `09-panel-library` (welcome count 0) · `10-village-hall` +
  `10b-village-hall-clean` · `11-my-home-cherry` + `11b-my-home-clean` ·
  `12-winter` · `13-autumn` · `14-spring` · `15-reduced-motion` · `16-mobile` ·
  `17-life-a` / `18-life-b` (life-motion proof) · `_diag12` (state probe).
- **Baseline (9 files, pre-phase-4)**: `/tmp/opencode/baseline/`
  (incl. `08-home-closeup.png` documenting the cherry-on-roof bug).

All 21 inspected as images; two script defects found during inspection (stale season
shots, overlay missed by screenshot latency) were fixed in the capture script and the
shots re-taken — final set verified correct.

---

## 17. Limitations

- **SwiftShader (headless) screenshot latency** can exceed the welcome overlay's 700 ms
  minimum — the overlay shot needed a deliberate GLB-delay route; real GPUs won't hit this.
- **Birds** are proven by motion between two clipped frames (`17/18-life-b`), not a
  dedicated close-up — they're small at overview distance by design (subtle life).
- **Idle-orbit phase** in tests can't assert an exact angle (frame timing varies);
  tests assert direction/bounds/period-range instead.
- **Cottage upgrades are procedural** — they match the kit style but aren't hand-modeled
  GLBs; if portfolio-quality cottage renders are ever wanted, that's a separate asset pass.
- **Horizon peaks are seeded, not authored** — deterministic and varied, but not a
  specific real skyline; regenerating the seed changes the silhouette.
- The Village Hall GLB is +59% bytes (still only 216 kB, lazy-loaded); if more destinations
  get rebuilt, consider Draco/meshopt — deliberately **not** introduced here to avoid
  touching the existing six GLB pipeline.
- No git history exists for before/after diffs (repo has no commits); comparisons above
  come from the phase-3.4b report tables and baseline screenshots.
