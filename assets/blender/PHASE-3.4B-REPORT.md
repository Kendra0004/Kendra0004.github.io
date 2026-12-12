# Phase 3.4B — five detailed Hoshimura village buildings

Phase 3.4A (My Home + site integration) is unchanged. This phase models the
five remaining buildings in Blender, exports one GLB each, integrates them
into the R3F village (replacing the procedural versions, with the procedural
code kept as error-boundary fallbacks), and re-verifies the whole site.

## 1. Objective and scope

Model Library, Technology Center, Inventor's Workshop, Village Hall and
Post Office in Blender (one shared, handcrafted Japanese-countryside style:
natural wood, layered gable/skillion roofs, detailed framed windows, warm
interior glow, muted palette from the existing `MAT_*` set), export each as
an optimized GLB, and integrate them into the existing R3F village so all
six buildings (My Home + five) share one style. Stage A (Library + Technology
Center) then Stage B (Workshop + Village Hall + Post Office) were run in
that order. No commit, tag or release.

## 2. Tooling and execution mode (explicit)

- **Blender build/export ran headless**: `blender --background
  assets/blender/hoshimura_master.blend --python <driver>`. The MCP
  (`mcp-for-blender`) server is not running and the GUI `open_mainfile`
  path is known to crash; no scene operation was done through MCP.
- **Three.js work ran in the browser via R3F/drei** (`useGLTF`, clones,
  shadow flags, Suspense/error boundaries). Website screenshots were taken
  with headless Chromium (Playwright) against `vite preview`.
- Nothing was fabricated: geometry comes from the kit helpers and the
  per-building scripts; the GLBs were parsed with three's `GLTFLoader`.

## 3. Build pipeline

- Shared kit: `assets/blender/buildings/kit.py` — palette material
  creation (mirrors `src/village/buildings/materials.ts` /
  `assets/blender/materials/palette.json`, now 35 materials), site→Blender
  frame conversion, primitives, layered gable roof (`roof()`), skillion
  roof (`skill_roof()`), hip roof, pent roof, windows (with `display=True`
  for contents behind glass), bookshelves of coloured spines, workstation
  dioramas, tool walls, doors, lanterns, fences, hedges, flowers, rocks,
  post boxes, and the export join (bake transforms, join per material).
- Headless driver: `assets/blender/buildings/build_headless.py` — loads the
  master, imports the building script named by `-- <slug>`, calls
  `K.begin(...)`, builds, saves the editable master, renders the five
  reference angles, then exports the GLB (root transform zeroed, parts
  joined per material) without saving the joined scene.
- Per-building scripts: `build_village_library.py`, `build_technology_center.py`,
  `build_inventors_workshop.py`, `build_village_hall.py`, `build_post_office.py`.
- Blender org: collections `Building_Library`, `Building_Technology_Center`,
  `Building_Inventors_Workshop`, `Building_Village_Hall`,
  `Building_Post_Office`; roots `VillageLibrary_ROOT`, `TechnologyCenter_ROOT`,
  `InventorsWorkshop_ROOT`, `VillageHall_ROOT`, `PostOffice_ROOT`. All
  objects are parented to their root (identity parent inverse) so the
  editable master shows each building at its site position; the exported
  GLBs keep building-local coordinates (origin at the footprint centre,
  front at +Z), verified by mesh bounding boxes (e.g. the library wall
  centre at `(0, 2.2, 0)`).
- The editable master `assets/blender/hoshimura_master.blend` contains all
  five buildings (plus My Home from Phase 3.4A).

## 4. The five buildings and their required features

- **Village Library** (footprint 8.0 × 4.6, site `(-23, -12.3)`): plank
  walls with battens, tiled gable roof with porch depth, two tall
  display windows with coloured book spines behind the glass, a small
  shoji on the garden side, entrance portico (deck, posts, hip roof,
  lanterns, steps), door, hanging sign on a post, fenced reading garden
  (fence, bench, hedge, flowers, stepping stones, rocks, garden lantern).
- **Technology Center** (9.5 × 5.4, site `(20, -11.2)`): timber frame,
  plaster walls, skillion roof (high front edge) with ribs/fascia, clerestory
  band under the high edge, two workstation windows (desk, monitor,
  keyboard, chair behind glass), glazed entrance under a cantilevered
  concrete canopy with a warm downlight, planters, shrubs, rocks, sign.
- **Inventor's Workshop** (7 × 4 main body + low east annex, site
  `(20, 2.0)`): plank walls, shingle gable with stovepipe breaking the
  roofline, three workshop windows (tool dioramas / pegboard tools behind
  glass), sliding barn door half-open over a warm interior glow, annex
  with workbench (vise), sawhorse, saw, stacked crates, barrel, log pile.
- **Village Hall** (9 × 3.6, site `(0, -18.2)`): larger civic massing
  (plaster/timber walls, muted gable roof), double doors, covered porch
  (deck, posts, hip roof, steps), noticeboard, stone path + stepping
  stones, garden (fence, hedge, flowers, rocks, shrub). No railway
  elements.
- **Post Office** (5 × 3.4, site `(11.5, 1.7)`): white plaster walls,
  red-brown gable roof, red fascia band, enamel sign board with emblem
  over the door, glazed door with transom glow, wall lamp, red Japanese
  post box by the path, garden (hedge, flowers, stepping stones).

## 5. GLB exports

Location: `assets/blender/exports/` (copied to `src/village/assets/`).
Structural check: `node assets/blender/buildings/verify_glb.mjs <name>.glb`
(parses via three's GLTFLoader; no cameras/lights; bounding box on the
ground). Triangle counts computed the same way.

| GLB | meshes | materials | triangles | bytes |
| --- | --- | --- | --- | --- |
| village_library.glb | 22 | 22 | 3,158 | 248,980 |
| technology_center.glb | 20 | 20 | 1,872 | 161,144 |
| inventors_workshop.glb | 16 | 16 | 2,860 | 212,268 |
| village_hall.glb | 15 | 15 | 1,634 | 136,096 |
| post_office.glb | 18 | 18 | 1,128 | 95,692 |

Total new payload: 944,180 bytes (≈ 923 kB) on top of My Home
(206,652 bytes / 3,334 triangles). All materials come from the shared
palette (35 materials).

## 6. Site integration

- New shared loader: `src/village/buildings/GLBBuilding.tsx` — `useGLTF`,
  clones the cached scene (never mutates it), sets `castShadow` /
  `receiveShadow` on every mesh, and wraps the load in `Suspense` +
  an error boundary that falls back to the procedural building.
- Building components now load their GLB and position it at the anchor the
  procedural version used (GLB origin = footprint centre, front at +Z):
  library `[-23, 0, -12.3]`, technology center `[20, 0, -11.2]`,
  workshop `[20, 0, 2.0]`, post office `[11.5, 0, 1.7]`,
  village hall `[0, 0, -18.2]`.
- The previous procedural code is kept as the fallback
  (`VillageLibraryProcedural`, `TechnologyCenterProcedural`,
  `InventorsWorkshopProcedural`, `PostOfficeProcedural`,
  `VillageHallProcedural`).
- `RailwayStation.tsx` deleted; `VillageScene.tsx` now renders
  `VillageHall`. `RailwayStation` id/route (`station` → `/resume`) kept;
  the name is "Village Hall" and its section is "Career Timeline".
- Verified in the browser: all six GLBs (My Home + five) are requested on
  the village page and parse without console errors; portfolio routes
  request no GLB and no VillagePage chunk.

## 7. Verification and gates

- `tsc -b`: 0 errors.
- `oxlint`: 0 warnings.
- `vitest run`: 122/122 passed (13 files).
- `playwright test`: 64 passed, 8 skipped (desktop + mobile projects).
- `npm run build`: success. Entry chunk 296.47 kB (92.96 gzip); VillagePage
  chunk 1,076.83 kB (285.69 gzip); each new GLB is its own asset chunk
  (lazy), portfolio routes load none of them.
- GLB structural check (per GLB): parse OK, no cameras/lights, counts as
  in section 5.
- Orbit behaviour preserved (pointer parallax/damping tests pass), six
  destination mappings verified (home/library/tech-center/workshop/
  station→Village Hall/post-office), Village Hall → Career Timeline,
  `/resume` preserved, no "railway" wording anywhere in `src/` or `e2e/`.

## 8. Visual verification

- Blender reference renders (front, front-left, front-right, side,
  iso/elevated three-quarter) for each of the five buildings:
  `assets/blender/renders/<building>_{front,front_left,front_right,side,iso}.png`.
- Website screenshots at 1920×1080, 1440×900, 1366×768, 1024×768,
  768×1024, 390×844: overview, orbit-left, orbit-right, and six close-ups
  (one per building via `?section=<id>`):
  `assets/screenshots/phase-3.4b/site-<size>-{overview,orbit-left,orbit-right,closeup-<id>}.png` (54 files).

## 9. Files

- Blender: `assets/blender/buildings/kit.py`, `build_headless.py`,
  `build_village_library.py`, `build_technology_center.py`,
  `build_inventors_workshop.py`, `build_village_hall.py`,
  `build_post_office.py`, `verify_glb.mjs` (now parameterized by GLB
  path); exports in `assets/blender/exports/`; master
  `assets/blender/hoshimura_master.blend`; README updated.
- Site: `src/village/buildings/GLBBuilding.tsx` (new), `VillageHall.tsx`
  (new; replaces `RailwayStation.tsx`, deleted),
  `VillageLibrary.tsx`, `TechnologyCenter.tsx`,
  `InventorsWorkshop.tsx`, `PostOffice.tsx` (GLB + fallback),
  `materials.ts` (palette alignment), `src/village/scene/VillageScene.tsx`
  (renders VillageHall instead of RailwayStation).
- Assets: the five GLBs copied to `src/village/assets/`;
  screenshots in `assets/screenshots/phase-3.4b/` and
  `assets/blender/renders/`.

## 10. Notes

- Export convention: one mesh per material (join at export), same as My
  Home; the editable `.blend` keeps one object per part.
- `palette.json` was completed to mirror `materials.ts` (book colours,
  rail, ballast, screen, signBlue, shrubLight, shrubDark, stoneScatter,
  flowers) so the Blender materials match the site palette exactly.
- Renders were produced with headless EEVEE Next (software GL in this
  environment); GPU performance was not inferred from them.

## 11. Stop

No commit, tag or release. Phase 3.4B complete.
