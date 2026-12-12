# Phase 3.6 — Hoshimura Village Fixes: Final Report

Five targeted fixes on top of Phase 4, with no village rebuild, no new
phase and no git operations (the project folder is not a git repo).

| # | Fix | Result |
|---|-----|--------|
| 1 | Winter snow on the two cottages | 18 roof shells (12 GLB + 6 cottage pieces) |
| 2 | Bridge orientation | Rails now run along the crossing, both ends open |
| 3 | River banks | One organic water surface, varied width, smooth curves |
| 4 | Sky clouds | 3D + 2D-fallback clouds removed, sky/sun/mountains kept |
| 5 | Résumé button | Blue **Resume** (download icon) beside the season control → `/resume/resume.pdf` |

---

## 1. The two cottages

Found from the data, not assumed:

| Cottage | Component | Map footprint | World centre |
|---|---|---|---|
| `cottage-a` | `buildings/MassingBuildings.tsx` (procedural, decorative) | tiles (20,10) 6×5 | x −13, z −11.5 (north-west of the square) |
| `cottage-b` | same component | tiles (17,30) 7×5 | x −15.5, z 8.5 (next to the pond) |

Both build their shells from `BuildingDetails` (`Box` / `Roof`), i.e.
procedural geometry, not Blender GLBs.

## 2. Winter snow — root cause

`season/WinterSnow.tsx` never animates roofs directly: it builds a
**snow shell** for every mesh whose name matches
`ROOF_NAME_RE` (`…_roof`, `…_roofEdge`, `…_shingle`, `…_gable`,
`…_postRoof`). The six GLB roofs are named in Blender and matched.

The two cottages' slope and ridge boxes had **no name**, so they never
matched. Result: a straight load into winter produced 12 shells and
left both cottage roofs dark. A second, smaller bug: the roof set was
collected once, while GLB roofs only arrive after the first frame — a
winter load that started before the GLBs resolved could miss them.

## 3. Winter snow — fix

- `BuildingDetails.tsx`: `Box` and `Roof` now accept `name` (and
  `snowName`); the two slope boxes get `<id>_roof`, the ridge gets
  `<id>_roofEdge`. `MassingBuildings` passes `e.kind`, so the cottages
  are `cottage-a_roof` / `cottage-b_roof` exactly like a GLB roof. The
  procedural fallbacks (Village Hall, Post Office, Inventors'
  Workshop, Village Library, My Home) use the same mechanism.
- `season/roofSnow.ts` (new): `ROOF_NAME_RE` and `collectRoofMeshes`
  extracted, pure and unit-testable.
- `WinterSnow.tsx`: re-checks the scene's roof set every 15 frames and
  **rebuilds** the shells when the count changes (GLBs arriving late,
  a failed GLB swap), disposing the old group. Shells fade in with the
  season, are disposed on leaving winter, and the `data-winter-snow`
  test hook is deleted.
- Result: 18 shells — 2 per GLB building (12) + 2 slopes and 1 ridge
  per cottage (6). Snow follows the real slopes, hips and ridges; no
  free-floating blocks, no model edits, only in winter.

## 4. Bridge — orientation

Derived from the tile data (`MAP_ROWS`), not rotated by eye:

- river water rows 36–39 → world z 12…16, flowing **east–west**, so
  flow = +X,
- bridge tiles tx 33–37 × ty 36–39 → deck **x −3…2, z 12…16**,
- village path cols 34–35 → crossing **north–south** at x −2…0.

The old rails ran along the deck's north and south long edges (i.e.
along the river flow), fencing off both path entrances. The rails now
run **north–south along the deck's west and east edges** (`x = −3` and
`x = 2`, spanning z 12…16): parallel to the planks, perpendicular to
the flow, open at both path ends. The geometry is shared from the new
`world/bridge.ts` (`BRIDGE`, `BRIDGE_TILES`), which `Scenery` and the
tests both consume. Deck height 0.12 keeps it above the highest wave
(0.078); the village itself was not rotated.

## 5. River — organic banks

`world/river.ts` (new, pure) replaces the rectangular water tile quads:

- `riverCenter(x)` / `riverHalfWidth(x)`: two slow sine bands give a
  gently winding centreline and a width that visibly varies
  (≈2.7…4.0 units after the band clamp).
- Banks are **clamped to the water band** (north 12…13.4, south
  14.6…16), so the water never invades a land tile that carries a tree,
  tuft or pebble; **pinned to z 12/16 across the bridge footprint** so
  the deck and rails meet the water exactly; **damped across the boat's
  run** so the hull (HULL_D 1.0, z 13.5) always has water underneath.
- Rendering: one smooth grid surface (0.4 × 10 steps) replaces the
  water quads (`Terrain` now excludes `water` from the instanced
  quads). The pond is a radial fan clamped onto the river's north bank;
  each mouth corner is cut once (Chaikin) so the confluence is smooth —
  the largest pond turn is now 24° instead of the 45° hinge the clamp
  used to leave.
- Shoreline: a 0.32-unit damp-earth strip hugging both banks and the
  pond rim (`buildShoreGeometry`), no strip across the mouth.
- Water shader: one shared `MeshStandardMaterial` with two restrained
  sines (`0.016·sin(x·0.7 + t·1.1) + 0.012·sin(z·1.3 − t·0.8)`), base
  y 0.05, roughness 0.45; frozen under `prefers-reduced-motion`. Winter
  keeps the water colour — the water is never snow-covered.
- Reeds/rocks (`riverBankSpots`) follow the real bank curve, exclude
  the bridge footprint and the pond connection, and are filtered to
  dry ground on both banks.
- All four seasons keep their water colour; the tile map (`MAP_ROWS`)
  is untouched, so paths, walker routes, the boat line, the bridge
  tiles and every existing test still hold.

## 6. Clouds

Removed completely:

- `Clouds` component deleted from `scene/VillageEnvironment.tsx`
  (the module now exports `SkyDome` only), its mount removed from
  `VillageScene.tsx`, and the 2D-fallback cloud drawing removed from
  `render/background.ts` (signature simplified to
  `drawBackground(ctx, camera, zoom, view, mapSize)`; the dead
  `VillageCanvas` caller updated).
- Preserved and verified: sky gradient/shader, pink spring sky, the
  seasonal skies, sun glow, both layered mountain ranges, the forest
  horizon and the fog.
- No replacement objects; no cloud code remains in `src` outside the
  regression test and documentation comments.

## 7. Resume folder

Created `public/resume/` containing only `README.md` (drop-in
instructions). No PDF was added — see §9. The build copies it to
`dist/resume/README.md`.

## 8. Résumé button

Reusable component `src/portfolio/components/ResumeDownload.tsx`,
used in the Village Hall panel header, the direct `/resume` page body
and the Contact page:

```tsx
<a
  href="/resume/resume.pdf"
  download="Kendra_Bikram_Ninglekhu_Resume.pdf"
  className="btn-pixel btn-pixel--primary"
  aria-label="Download Resume (PDF)"
  data-testid="resume-download"
>
  <Download size={14} aria-hidden="true" /> Resume
</a>
```

- **Exact URL `"/resume/resume.pdf"`** → `public/resume/resume.pdf`.
- In the Village Hall → Résumé / Career Timeline panel it sits in the
  sticky header, immediately beside the season (weather) control and
  before the close button; the panel body keeps the Summary and
  Career Timeline untouched. The direct `/resume` route renders the
  same button at the top of the page body (no duplicate inside the
  panel).
- Styling comes from the existing design system: indigo `#3f4a8f`
  (`--color-indigo`) background, warm-white `#fbf7ef` text, 2 px ink
  border, hard pixel shadow, design-system hover/active/focus
  (`:focus-visible` indigo outline). No new game-style UI, no rounded
  custom widget.
- Responsive: the panel header wraps on narrow screens — the building
  name keeps its full width on one line and the Resume / season /
  close controls sit on the next line, right-aligned. At 412×915 the
  button measures 115×38 CSS px; the same component renders on the
  direct `/resume` route.
- Always rendered — no `profile.resumeUrl` gate, no “PDF not supplied”
  placeholder, no fake success state. Dropping the PDF in and
  rebuilding is the only step needed.

## 9. No fake PDF

- `public/resume/` contains **no PDF** (README only); nothing was
  copied from the real résumé found on this machine.
- With the file absent the link is honest: a static host returns 404,
  while `vite preview` (and other SPA-history hosts) may answer with
  the app's HTML shell; either way there is no placeholder file and no
  success message pretending a download happened.
- Candidate for the owner to add later:
  `/home/limboofren/pendrive/New Folder/Files/Resume/resumeeee.pdf`
  (Kendra Bikram Ninglekhu, 2 pages, newest version dated Mar 4 2026;
  three older versions sit in the same folder). It was **not** copied —
  per the Phase 3.6 decision to leave the PDF absent.

## 10. Test results

| Gate | Command | Result |
|---|---|---|
| Types | `npx tsc -b --pretty false` | clean |
| Lint | `npx oxlint src e2e` | 0 warnings, 0 errors |
| Unit | `npx vitest run` | 22 files, 217 tests passed |
| E2E | `npx playwright test` | 92 passed, 8 skipped, 0 failed (exit 0, 6.2 m) |

New regression coverage (32 tests):

- `world/river.test.ts` (16): band clamps, bridge pin at z 12/16,
  mid-line/boat hull always on water, width variation, no 90° corners,
  pond tiles/connection/rounded confluence, water tiles match the river
  band + pond block, water colours for all four seasons, shore
  decorations on dry land, finite geometry for river/pond/shore.
- `world/bridge.test.ts` (4): rails are two constant-x lines at the
  deck edges, span z 12…16, deck matches the map tiles, deck above the
  animated water.
- `season/roofSnow.test.ts` (5): cottage roofs match the same pattern
  as GLB roofs, all eight building ids found, ridge caps included,
  walls/doors/glass excluded, geometry without normals skipped.
- `scene/sky.test.ts` (2): `VillageEnvironment` exports only `SkyDome`;
  the 2D fallback uses no cloud tones while keeping sky/sun/mountains.
- `portfolio/pages/ResumePage.test.tsx` (4): button always visible,
  blue class, exact href/download name, button above the untouched
  timeline, no “not supplied” placeholder.
- `village/SectionPanel.test.tsx` (+1): the Village Hall panel exposes
  the download with the right href.
- `e2e/phase36.spec.ts` (3 × 2 projects): winter snow ≥18 shells and
  removal on leaving winter; Village Hall and `/resume` both show the
  button with the canonical href/download/text. The snow spec skips
  itself if headless WebGL falls back to the illustrated village (no 3D
  scene, consequently no shells) — one verification run hit that
  environment fallback, so the guard is there for slow headless GPUs,
  not to weaken the assertion.

Existing suites were not weakened; the only edits to old tests are an
import path (`roofSnow`) and the added Village Hall button assertion.

## 11. Build

`npm run build` succeeds (see asset table below). No new runtime
dependencies; Three.js stays lazy behind the village route.

```
dist/assets/index-BSMzbFdu.css         40.48 kB  (gzip ≈ 16.8 kB)
dist/assets/index-D28nU16t.js         295.91 kB  (gzip ≈ 92 kB)
dist/assets/VillagePage-DfaxMaXG.js  1,109.47 kB  (gzip ≈ 296.7 kB, lazy)
dist/assets/{village_library,village_hall,inventors_workshop,
             my_home,technology_center,post_office}.glb   94–244 kB
✓ built in 797 ms — only the pre-existing >500 kB chunk warning
dist/ total 2.7 MB
```

## 12. Screenshots

Directory: **`/tmp/opencode/phase36/`**

| File | Shows |
|---|---|
| `01-spring-overview.png` | spring overview, full village |
| `02-spring-overview-orbit.png` | same, after an orbit drag |
| `03-winter-overview.png` | winter overview, all 8 buildings + pond + boat |
| `04-winter-building-{station,library,tech-center,workshop,post-office,home}.png` | each of the six primary buildings in winter |
| `05-winter-cottage-a.png`, `06-winter-cottage-b.png` | both cottages in winter (snow on slopes + ridges) |
| `07-winter-bridge.png`, `10-spring-bridge.png` | bridge close-up, winter / spring |
| `17-bridge-side-a.png`, `17-bridge-side-b.png` | bridge from both orbit sides |
| `08-winter-river.png`, `11-spring-river.png` | river overview with curving banks |
| `18-winter-pond.png`, `19-spring-pond.png` | pond/river confluence close-up |
| `09-winter-boat.png`, `12-spring-boat.png` | boat on open water |
| `13-sky-{spring,summer,autumn,winter}.png` | cloudless sky, every season |
| `14-hall-panel-resume.png` | Village Hall panel, timeline below the header |
| `15-hall-panel-resume-mobile.png` | same panel at 412×915 |
| `20-hall-header-desktop{,-panel}.png` | Village Hall header: blue Resume beside the season control |
| `21-hall-header-mobile{,-panel}.png` | same header at 412×915 (controls wrap to a second row) |

## 13. Limitations

- **No PDF shipped** by decision; the button is intentionally live
  without a file. `vite preview` answers missing files with the SPA
  shell (200 HTML) rather than a 404 — a static host 404s. The real
  résumé is listed in §9 for the owner to drop in.
- **Snow is roof-only** by design: a 0.07 normal-offset shell of the
  roof geometry. Rails, fences, tree branches, the bridge and the
  ground keep their own winter palette; flat roofs get a uniform slab.
  Thin porch roofs read as slightly thick snow shelves.
- **Pond confluence**: the map's pond block and river band are joined
  as a rounded Y. The water edge is smooth (max 24° turn), but the
  decorative 0.32 shoreline strip breaks where the pond rim meets the
  river strip, leaving a small angular notch at the mouth.
- **Bridge**: the deck is the map's 5-tile-wide bridge platform, so it
  is visibly wider than the 2-tile path; the banks are deliberately
  straight under the deck (pin) and the rails sit at the deck edges.
- **Camera**: the idle orbit can drift the framing on long waits in
  headless runs; the default-framing screenshots were captured with
  reduced motion to lock the framing, while the two bridge-side shots
  are deliberately orbited angles.
- **Touch size**: the shared design-system button is 38 CSS px tall
  (below the 44 px touch guideline); it is unchanged from the rest of
  the UI.
- `cloudy` still exists as a value of the unrelated site
  `weatherPreference` setting; it does not render anything in the
  village sky.
