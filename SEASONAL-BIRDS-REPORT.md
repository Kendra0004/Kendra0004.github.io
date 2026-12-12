# Seasonal Birds — Report

## Previous and new bird counts

| Season | Birds before | Birds after |
|---|---|---|
| Spring | 2 (the two circle birds) | 6 (2 circles + 2 new arcs + 2 perches) |
| Summer | 2 | 8 (2 circles + 4 new arcs + 2 perches) |
| Autumn | 2 | 4 (2 circles + 2 new arcs) |
| Winter | 2 | 2 (unchanged) |

`data-animals` (rabbits 2 + cat 1 + birds): winter 5, spring 9,
summer 11, autumn 7.

## Winter unchanged

`SEASONAL_BIRDS.winter` is exactly `BIRD_CIRCLES` (same two circles,
same speeds, phases, heights). Winter renders no extra birds and no
perches. Verified by unit test (`winter keeps exactly the original
two circle birds`) and by the winter dataset count (5).

## Implementation

- `src/village/scene/villagerRoutes.ts`: `BIRD_CIRCLES` unchanged;
  added `SEASONAL_BIRDS` (per-season flight lists), `BIRD_PERCHES`
  (two static perch birds, Spring + Summer only) and
  `birdCountForSeason(season)`.
- `src/village/scene/Animals.tsx`: picks the seasonal bird list by
  the current season; spring/summer append the perches. Reuses the
  existing bird meshes (head sphere, wing planes, `birdMat`) and
  the existing wing-flap animation; radius-0 perch entries stay
  put (only the gentle bob + wing flap continue). The bird frame
  loop indexes the seasonal list (`birdList[i]`) instead of
  `BIRD_CIRCLES[i]` — the old code read `BIRD_CIRCLES[i].phase` for
  every bird, crashing with
  `TypeError: Cannot read properties of undefined (reading 'phase')`
  once seasonal birds (spring/summer/autumn) rendered.
- `src/village/components/VillageCanvas3D.tsx`: `data-animals`
  now uses `birdCountForSeason(season)`.

## Files changed

- `src/village/scene/villagerRoutes.ts`
- `src/village/scene/Animals.tsx`
- `src/village/components/VillageCanvas3D.tsx`
- `src/village/scene/birdRoutes.test.ts` (new)
- `e2e/phase4.spec.ts` (data-animals expectation 5 → 9 for the
  default spring season: 2 rabbits + 1 cat + 6 birds)

## Tests

| Gate | Command | Result |
|---|---|---|
| Types | `npx tsc -b --pretty false` | clean |
| Lint | `npx oxlint src e2e` | 0 warnings, 0 errors |
| Unit | `npx vitest run` | 22 files, 194 tests passed |
| E2E | `npx playwright test` | 99 passed, 1 skipped, 0 failed (exit 0) |
| Build | `npm run build` | ok (~0.6 s) |

New unit tests (`src/village/scene/birdRoutes.test.ts`): winter
equals the original list; spring/summer/autumn counts
(6/8/4 vs previous 2/2/2); perches only for spring/summer; no
duplicate bird spots.

## Screenshots

Directory: `/tmp/opencode/phase36/`
- `30-birds-spring.png` (9 animals: 2 rabbits + 1 cat + 6 birds)
- `30-birds-summer.png` (11 animals: 8 birds)
- `30-birds-autumn.png` (7 animals: 4 birds)
- `30-birds-winter.png` (5 animals: 2 birds — unchanged)
- `verify-spring.png`, `verify-summer.png`, `verify-autumn.png`,
  `verify-winter.png` (same counts per season, loaded via the
  persisted season in localStorage)
