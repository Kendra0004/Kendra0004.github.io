# Phase 3.5 — interactive four-seasons environment

Phase 3.4B (five detailed buildings → GLBs → R3F integration) is unchanged.
This phase adds one thing: a visitor-selectable four-seasons system (Spring /
Summer / Autumn / Winter) that transforms the whole village in place. No model,
destination, portfolio content, route or game mechanic changed. No commit, tag
or release was made.

## 1. Objective and scope

Give portfolio visitors a compact, accessible season selector that re-colours
sky, lighting, terrain, vegetation and particles across the whole village with
a smooth ~1.2 s blend; in winter, snow covers the terrain and the roofs of all
six Blender buildings (without touching the GLBs or the Blender master). The
season persists across panel open/close, navigation and reloads; Spring is the
default. Everything is verification-driven: unit tests, Playwright e2e and real
browser screenshots were captured and inspected before reporting.

Explicitly out of scope (and not done): gameplay, HUD, time-of-day slider,
weather systems beyond the season particles, new buildings, rebuilds of the
village or the six GLBs, portfolio content changes, commits/phases.

## 2. Tooling and execution mode (explicit)

- No Blender work at all this phase: the six GLBs in `src/village/assets/` are
  byte-identical to `assets/blender/exports/` (md5 unchanged from 3.4B). The
  Blender master was not opened.
- Three.js work ran in the browser via R3F/drei, as before. Screenshots were
  taken with headless Chromium (Playwright) against `vite preview`, then
  verified **programmatically** with ImageMagick (`compare -metric AE`,
  colour histograms — this model cannot view images, so "visual verification"
  means measurable pixel evidence plus DOM probes, see §11).
- Scratch scripts (`.seasonshots.mjs`, `.snowprobe*.mjs`) were deleted after
  use; only the screenshot PNGs remain in the repo.

## 3. Architecture

New module `src/village/season/` (one source of truth, no duplicated village):

| File | Role |
| --- | --- |
| `seasonTypes.ts` | `Season` type, `SEASONS`, `SEASON_META` (label + icon id), `DEFAULT_SEASON = 'spring'`, `SEASON_STORAGE_KEY = 'hoshimura-season'` |
| `seasonConfig.ts` | `SeasonConfig` interface + the four configs + `blendConfig()` / `hexLerp()` |
| `seasonHooks.ts` | `SeasonContext`, `useSeason()` (throws outside provider), `useSeasonConfig()` (returns the blended config; falls back to spring outside a provider) |
| `SeasonProvider.tsx` | target/transition state, localStorage persistence, single stable 50 ms interval driving the blend via refs, reduced-motion instant switch |
| `SeasonalParticles.tsx` | config-driven petals / leaves / falling snow (replaces the old hard-coded Sparkles) |
| `WinterSnow.tsx` | roof snow shells for all six GLBs (exports `ROOF_NAME_RE`) |
| `WinterVegetation.tsx` | snow dusting on evergreen hedge/shrub materials shipped inside the GLBs |

UI: `src/village/components/SeasonSelector.tsx` (+ test).

Wiring (modified files): `VillagePage.tsx` (provider wrap + HUD selector),
`SectionPanel.tsx` (selector relocates into the panel header while open),
`scene/VillageScene.tsx` (renders `SeasonalParticles`, `WinterSnow`,
`WinterVegetation`), `scene/VillageEnvironment.tsx` (sky-dome uniforms),
`scene/VillageLighting.tsx` (hemi/ambient/sun), `scene/Scenery.tsx` (canopies,
pines, shrubs, flowers, meadow patches, mounds, reeds, field rows),
`scene/Horizon.tsx` (distant tree-line), `terrain/Terrain.tsx` (tiles, grass,
snow-covered paths), `App.tsx` (plain lazy `VillagePage` — no provider there,
so portfolio routes never load the season code).

`SeasonProvider` lives inside `VillagePage` (as `VillagePageInner` + exported
`VillagePage`), not in `App.tsx`: tests that render `VillagePage` get season
state, and portfolio routes keep zero Three.js/season payload.

## 4. The four seasons

All four configs share `transitionMs: 1200`. Highlights (full values in
`seasonConfig.ts`):

- **Spring (default)** — the original 3.4B palette: pink sky (`#f0b7c7`),
  fresh green grass `#8fc47a`, petals falling, `canopyScale: 1`.
- **Summer** — deep green grass `#7cc96a`, blue-ish sky (`#cfe8f2`), brightest
  sun (2.2), no particles, denser canopy tones.
- **Autumn** — orange/red/gold canopy (`#c96f4a` / `#d9a13b`), golden ground
  `#d9a45b`, warm sky `#f2c9a0`, falling-leaf particles, forest line
  `#a88a4e`.
- **Winter** — cool sky `#b8cfe0`, dim sun (1.4), snow terrain `#d7dee8`,
  snow paths `#cfd6de`, bare-looking trees (`canopyScale: 0.35`), falling
  snow, `snow: true`, forest `#b7c6bd`.

`blendConfig(from, to, t)` lerps every colour/intensity/`canopyScale`, so the
transition blends sky + lighting + terrain + vegetation together. The snow flag
and particle kind switch at the blend level (snow fades in/out via its own
0.6 s opacity ramp; particles crossfade).

## 5. Selector UI and accessibility

Compact `btn-pixel` button (season icon + label, `aria-haspopup="menu"`,
`aria-expanded`) opening a small `role="menu"` of four `role="menuitemradio"`
options with `aria-checked` on the active one. Behaviour:

- Active option highlighted; clicking it commits and closes the menu.
- Focus moves to the active option on open; ArrowDown/ArrowUp rove with real
  DOM focus; Enter commits the highlighted option; Escape closes and returns
  focus to the button; pointer-down outside closes.
- Desktop/tabletap/mobile: sits top-right in the HUD, never overlaps the
  canvas hotspots; menu is `z-50`.
- **Panel-open access**: while a building panel (`z-40` modal with focus trap)
  is open, the HUD copy unmounts and the selector renders *inside the panel
  header*, i.e. inside the trap — reachable by Tab, visible, and it does not
  fight the modal backdrop (a `z-50` copy behind the backdrop would be visible
  but unclickable/unfocusable, which the e2e test caught). Closing the panel
  restores the HUD copy with the season intact.

## 6. Winter snow coverage

- **Terrain**: winter terrain/path/grass colours come from the config
  (`#d7dee8` etc.), so the ground reads snow-covered — not a white overlay:
  the winter overview's dominant ground colour is a cool blue-grey snow tone
  with the path rims and water still visible.
- **Paths and bridge**: `SnowPaths` in `Terrain.tsx` renders inset (0.84×)
  quads at `y + 0.015`, so a strip of the underlying path material stays
  visible around each snow patch.
- **All six roofs**: `WinterSnow.tsx` finds every mesh whose name matches
  `ROOF_NAME_RE = /_(roof|shingle|postRoof|roofEdge|gable)$/i` — the joined
  GLB meshes `MyHome_roof/roofEdge`, `VillageLibrary_roof/roofEdge`,
  `TechnologyCenter_roof/roofEdge`, `InventorsWorkshop_shingle/roofEdge`,
  `VillageHall_roof/roofEdge`, `PostOffice_postRoof/roofEdge` (12 meshes) —
  clones each roof geometry and inflates it along its normals by 0.07
  (`SNOW_THICKNESS`), producing a snow shell that follows the real gables,
  skillions and ridges exactly. A unit test asserts the regex matches all six
  buildings' roof meshes and ignores non-roof meshes.
- The shells are built and faded from `useFrame` (retrying a few times per
  second until GLBs exist), so winter persisted across a reload also gets snow
  (verified: 12 shells after reload). Fade-in 0.6 s, fade-out 0.4 s, then
  geometry + material disposal — no popping, no leaks.
- **GLB hedges/shrubs** keep their evergreen geometry year-round;
  `WinterVegetation` lerps shared materials matching `/hedge|shrub/i` toward
  snow (originals memoised per material so repeated switching never drifts the
  palette).
- No Blender file, GLB, hotspot, camera position or building coordinate was
  modified.

## 7. Transitions, motion and reduced motion

- One 50 ms interval in `SeasonProvider` drives `transition.t` 0→1 over
  `transitionMs` (1200 ms) through refs — no per-component timers, no re-render
  storms; components subscribe via `useSeasonConfig()` and read the blended
  config.
- Vegetation/terrain instanced meshes re-fill on colour change via `key`
  props derived from the blended colours (`canopyKey`, `pineKey`,
  terrain/shrub/flower keys) — a local ref re-fill, not a whole-village
  re-render.
- Particles crossfade with opacity; snow shells ramp 0.6 s; nothing pops.
- `prefers-reduced-motion` (via `settingsStore` reduced-motion override):
  the switch is instant — no interval, tests assert that.

## 8. Persistence and routing

- Season written to `localStorage['hoshimura-season']` on every change; read
  once on provider mount (default `spring` when absent/invalid).
- Survives: building panel open/close (same SPA session), portfolio-route
  round-trips (`/resume` → `/`), and full reloads (winter reload still builds
  the 12 snow shells).
- Direct routes (`/?section=<id>`, `/resume`, …) work; portfolio routes load
  no Three.js village and no season code (provider is inside `VillagePage`).

## 9. Performance and disposal

- No new lights: hemisphere/ambient/sun intensities are blended from the
  existing three lights; no per-season light creation.
- Particles are one instanced/points system whose colour/count follows the
  config — modest counts (≤ a few hundred), mobile-friendly.
- Snow shells: one geometry clone per roof mesh (12 total), disposed on
  leaving winter; `WinterVegetation` mutates existing materials in place and
  restores them (nothing allocated per frame).
- Instanced scenery re-uses `useMemo` spot layouts; only colours/scales
  recompute per transition frame.
- Bundle after this phase: entry `296.47 kB / 92.96 gz` (unchanged),
  `VillagePage` chunk `1,087.91 kB / 289.58 gz` (was 1,076 kB / 285.7 gz —
  ~+12 kB raw / ~+4 gz for the whole season system).

## 10. Tests and gates

Unit (vitest) — **145/145 passing, 15 files, no existing test weakened**:

- `src/village/season/season.test.tsx` (13): four configs exist and differ,
  default is Spring, switching works, state propagates to consumers, blend is
  gradual (mid-transition ≠ either endpoint), reduced motion switches
  instantly, persistence across provider remounts, repeated switching
  (no drift/leak), `ROOF_NAME_RE` matches all six buildings' 12 roof meshes
  and rejects non-roof names, snow flag only in winter.
- `src/village/components/SeasonSelector.test.tsx` (9): renders current
  season, opens menu, four options with active highlight, selecting commits +
  closes, Enter commits the highlighted option, Escape/arrows/outside-click,
  ARIA roles (`menu`/`menuitemradio`/`aria-checked`), keyboard flow.
- `src/village/VillagePage.test.tsx` (+1): season picked in the HUD survives a
  building panel opening and closing, and stays in localStorage.
- `src/village/SectionPanel.test.tsx`: now wraps the panel in `SeasonProvider`
  (the panel header renders the selector); assertions unchanged.

e2e (Playwright) — **70 passed + 8 skipped** (baseline 64 + 8; +6 = 3 new
tests × desktop/mobile): season switch + persistence across routes; selector
usable while a building panel is open (clickable inside the modal, closes,
returns HUD selector); menu keyboard operable with focus return on Escape.

Gates (all green, nothing skipped or weakened):

- `npx tsc -b` → 0 errors
- `npx oxlint` → 0 warnings/errors
- `npm test` → 145/145
- `npx playwright test` → 70 passed, 8 skipped
- `npm run build` → OK (entry 296.47 kB/92.96 gz, VillagePage 1,087.91 kB/289.58 gz)

## 11. Visual verification (real browser screenshots)

13 PNGs in `assets/screenshots/phase-3.5/`, captured from `vite preview`
(1920×1080, mobile 390×844) with zero page/console errors:

- `season-1920x1080-{spring,summer,autumn,winter}-overview.png` — four season
  overviews.
- `closeup-winter-{home,library,tech-center,workshop,village-hall,post-office}.png`
  — six winter building close-ups (`/?section=<id>` with winter persisted).
- `selector-desktop-1920x1080-open.png`, `selector-mobile-390x844-open.png` —
  open menu in the HUD on desktop and mobile.
- `selector-in-panel-desktop-1920x1080-open.png` — open menu inside a building
  panel header.

Programmatic inspection (this model cannot view images, so every claim below is
measured):

- **Seasons differ**: pairwise `compare -metric AE` on the four overviews —
  all six pairs differ heavily (13–20% of pixels; spring vs winter 417,197 px
  ≈ 0.20).
- **Winter ground is snow, not a flat overlay**: ground-crop histograms —
  spring dominant `#7C9559` green; summer `#6EAD5B` deep green; autumn
  `#B2783C` amber; winter dominant `#A1A9B8` cool snow-grey with the water
  (`#788CA1`) and dark roofs still visible (no whole-scene white-out: no
  near-white dominance, paths/bridge rims remain).
- **Roof snow on all six buildings**: winter vs 3.4B spring close-ups differ
  4–5% AE each; the village-hall close-up's upper half shifts from dark roof +
  green (`#4E5445`) to cool snow tones (455k px of snow-grey where the roof
  is), while wall whites (`#F3EAD8`) stay identical. DOM probe:
  `document.body.dataset.winterSnow = 12` — exactly the 12 roof meshes of the
  six buildings, present in winter and after a winter reload, absent in
  spring/summer/autumn.
- **Selector renders open**: the menu region shows paper-panel pixels
  (`#F4F2EE`≈ 0.33 fraction) on the desktop HUD shot and in the panel-header
  shot, versus the plain overview/close-up without them; the mobile shot shows
  the paper panel too.

## 12. Files, limitations and stop

Created: `src/village/season/{seasonTypes,seasonConfig,seasonHooks}.ts`,
`{SeasonProvider,SeasonalParticles,WinterSnow,WinterVegetation}.tsx`,
`season.test.tsx`, `src/village/components/SeasonSelector.tsx` (+ test),
`PHASE-3.5-REPORT.md`, `assets/screenshots/phase-3.5/` (13 PNGs).
Modified: `VillagePage.tsx`, `SectionPanel.tsx` (+ test), `App.tsx`,
`scene/{VillageScene,VillageEnvironment,VillageLighting,Scenery,Horizon}.tsx`,
`terrain/Terrain.tsx`, `e2e/smoke.spec.ts` (+3 tests).
Deleted: nothing except my own scratch probe scripts.

Limitations (honest): snow on roofs is an inflated shell of the existing roof
geometry — it reads as accumulated snow on the gables/ridges but does not add
drifts or icicles; GLB hedges/shrubs are tinted rather than re-modelled, so
their silhouettes stay leafy in winter (canopy trees shrink via
`canopyScale`, hedges only desaturate); screenshots were verified by pixel
statistics, not by human eyesight; the seasons system is portfolio
decoration only, as specified.

Stop here. No commit, tag, release, phase or further change was made.
