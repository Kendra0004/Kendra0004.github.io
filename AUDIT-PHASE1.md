# Hoshimura — Phase 1 Audit (source of truth)

Audit date: 2026-09-24. Verified against actual source and a built
`dist/` (vite preview, `dist/assets`).

## A. Completed features (verified in source)

| Feature | Evidence |
|---|---|
| Six buildings → portfolio destinations | `src/App.tsx` routes: `/about`, `/education`, `/experience`, `/projects`, `/career`(village hall panel), `/contact`; `src/village/locations.ts` maps building ids to routes |
| Village route lazy-loads WebGL chunk | `src/App.tsx:12` `lazy(() => import('./village/VillagePage'))`; `e2e/phase33.spec.ts:62` asserts portfolio routes never request the WebGL chunk |
| Camera flight + content open/close + URL sync | `src/village/navigation.ts` state machine; `VillagePage.tsx` URL ↔ state sync; e2e `phase4.spec.ts` (back/forward, deep link) |
| Keyboard/touch building selection | DOM hotspot buttons; e2e `smoke.spec.ts:280`, `:304` |
| No camera motion from passive mouse | `src/village/interaction/orbitControl.ts` (passive cursor ignored); e2e `phase33.spec.ts:74,107` |
| Drag orbit + idle yaw-only orbit | `orbitControl.ts`; e2e `phase34.spec.ts`, `phase36.spec.ts` |
| Four-season system + season selector + persistence | `src/village/season/*`; e2e `smoke.spec.ts:113,129,148` |
| Seasonal birds (Spring/Summer/Autumn) + Winter unchanged | `villagerRoutes.ts` `SEASONAL_BIRDS`, `BIRD_PERCHES`; `Animals.tsx`; unit tests `birdRoutes.test.ts` |
| WebGL fallback | `VillageCanvas3D.tsx:36-49` feature detect + `VillageFallback`; e2e `smoke.spec.ts:322` |
| Loading screen for village | `App.tsx` `VillageLoading` (Suspense fallback), sky-matched, `role="status"` |
| Reduced-motion support | `useReducedMotion.ts`, season transitions skip blend; e2e `phase33.spec.ts:167` |
| Content centralised in `src/content/` | `src/content/index.ts` barrel; all pages import `from '../../content'` |
| Contact form never fakes success | `contactValidation.ts` endpoint check; e2e `smoke.spec.ts:75` |
| Unit + e2e test suites | vitest: 22 files / 194 tests; Playwright: 5 specs / 46 tests (desktop+mobile) |
| GLB error boundary → procedural fallback | `GLBBuilding.tsx` `GLBBuildingBoundary` |
| Instanced vegetation | `Scenery.tsx`, `Horizon.tsx` (`instancedMesh`) |
| Shadow pass single 2048 sun | `VillageLighting.tsx:19-31` |
| No API keys / secrets in source | grep clean; `.env.example` documents optional `VITE_CONTACT_ENDPOINT` |

## B. Incomplete / missing (Phase requirements not met)

1. **`public/files/` + `/files/resume.pdf` missing** — resume path is
   `/resume/resume.pdf` (`ResumeDownload.tsx:14`), no PDF anywhere
   (`find . -name resume.pdf` → none). Phase 4 requires a dedicated
   `public/files/` folder and stable `/files/resume.pdf` path.
2. **Root `README.md` is the Vite template** — no dev/build/preview/
   deploy/content-editing documentation.
3. **`docs/CONTENT_EDITING_GUIDE.md` missing** (`docs/` absent).
4. **No `robots.txt` / `sitemap.xml`** in `public/`.
5. **No build optimisation config** — `vite.config.ts` contains only
   the vitest `test` block; no `build.*` options at all (chunking,
   compression, sourcemap policy, cache headers).
6. **No compression step** (gzip/brotli) in the build pipeline.
7. **Open Graph metadata incomplete** — no `og:url`, `og:site_name`,
   `twitter:card` (`index.html`).
8. **Responsive/viewport matrix not verified at 6 required sizes**
   (needs scripted pass).
9. **Lighthouse not run** (no lighthouse installed; needs an ad-hoc
   `npx lighthouse` run against the preview server).

## C. Broken / risky items

1. **Resume download 404s** — `/resume/resume.pdf` has no file behind
   it; button always visible (`ResumeDownload.tsx`).
2. **Resume filename hardcoded** — `Kendra_Bikram_Ninglekhu_Resume.pdf`
   (`ResumeDownload.tsx:15`) is personal info hardcoded outside
   content files; should derive from content or be a neutral constant.
3. **`public/resume/README.md` documents a path that does not exist.**

## D. Performance bottlenecks (measured on `dist/`)

| Asset | Size | Note |
|---|---|---|
| `VillagePage-*.js` | 1,108 KB (uncompressed) | three + R3F + drei + village code; already lazy |
| `index-*.js` | 296 KB | React + router + portfolio |
| 6 GLB files | 1.11 MB total | imported statically via `?url` in building components → fetched with village chunk |
| `index-*.css` | 40 KB | includes font imports |
| fonts (woff2) | ~16 KB | Silkscreen 400/700 |

- No `manualChunks` → three.js not split into a long-lived cacheable
  chunk; a village-code change re-downloads all 1.1 MB.
- No gzip/brotli in `dist/` (static host may add it, but the build
  does not).
- GLBs load in one shot with the village chunk (no staged loading).
- DPR capped at 2 (`VillageCanvas3D.tsx` `dpr={[1, 2]}`); shadow map
  2048²; two directional lights; instanced vegetation — already sane.
- No explicit hidden-tab render pause found in `VillageCanvas3D` /
  `VillageScene` (R3F default `frameloop="always"` keeps rendering).

## E. Technical debt / maintainability

1. `vite.config.ts` mixes vitest config into the app build config —
   works, but no build tuning exists to extend.
2. Resume path/filename duplicated across `ResumeDownload.tsx`,
   `ResumePage.test.tsx`, `SectionPanel.test.tsx`, `e2e/phase36.spec.ts`.
3. `public/resume/README.md` will become stale once the path moves.
4. Placeholder content (`contentStatus: 'placeholder'`) is expected
   and correctly flagged (owner input) — no fake data.

## F. Remaining production requirements checklist

- [ ] `public/files/` + `/files/resume.pdf` stable path (+ docs)
- [ ] Maintainer `README.md` (open/install/dev/edit/build/preview/deploy/troubleshoot)
- [ ] `docs/CONTENT_EDITING_GUIDE.md` with practical examples
- [ ] `robots.txt` + `sitemap.xml`
- [ ] Build config: chunk splitting (three.js), compression, cache-safe output
- [ ] Open Graph/Twitter metadata completion
- [ ] Responsive matrix pass (6 viewports) + fixes
- [ ] Console-error / failed-request sweep across all routes
- [ ] Lighthouse desktop + mobile measurements (targets, honest reporting)
- [ ] Load-transfer measurements (village vs portfolio, cold/warm)
- [ ] Production output hygiene check (dist contents)
- [ ] Phase 9 maintenance test (edit content → build → revert)
- [ ] Final evidence-based report
