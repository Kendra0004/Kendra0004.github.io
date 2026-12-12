# Hoshimura

An interactive 3D village that doubles as a portfolio: a stylised
Japanese countryside rendered with Three.js, where each of the six
buildings opens a portfolio section. Conventional portfolio pages
(`/about`, `/resume`, `/experience`, …) work without WebGL.

**You maintain this site entirely from VS Code** — all personal
content lives in plain TypeScript files under `src/content/`. You never
need to touch React components or Three.js for routine updates.

---

## 1. Open the project in VS Code

1. Install [VS Code](https://code.visualstudio.com/) and
   [Node.js 20+](https://nodejs.org/).
2. `File → Open Folder…` → select the project root (the folder that
   contains `package.json`).
3. When VS Code offers to install recommended extensions, accept —
   the TypeScript built-in extension is all you need.

## 2. Install dependencies

Open the integrated terminal (`Ctrl+`` ` or `View → Terminal`) and run:

```sh
npm install
```

## 3. Start the local development server

```sh
npm run dev
```

Vite prints a local URL (usually `http://localhost:5173`). Open it in
your browser. Edits hot-reload — no restart needed.

## 4. Edit content

All personal content is in `src/content/`:

| File | What it controls |
|---|---|
| `profile.ts` | Name, headline, tagline, summary, about paragraphs, resume filename |
| `education.ts` | Education history |
| `employment.ts` | Work experience |
| `projects.ts` | Project descriptions, tech stack, images, links |
| `skills.ts` | Skill groups |
| `certifications.ts` | Certifications and achievements |
| `social.ts` | Professional/social links |
| `timeline.ts` | Derived career timeline (usually no edit needed) |
| `types.ts` | Shared TypeScript types (advanced) |
| `index.ts` | Central exports (usually no edit needed) |

Each record carries `contentStatus: 'placeholder' | 'confirmed'`.
Replace `placeholder` records with your real information as you fill
them in — the site shows a small **Placeholder** badge on
`placeholder` records so nothing looks finished before it is.

Full walkthrough with copy-paste examples:
[`docs/CONTENT_EDITING_GUIDE.md`](docs/CONTENT_EDITING_GUIDE.md).

## 5. Add a new project

Open `src/content/projects.ts` and append an object to the `projects`
array. Copy the shape of the existing entry — `slug` becomes the URL
(`/projects/<slug>`), `images` are paths under `public/`, `stack` is
the technology list. Run the site and open `/projects`.

## 6. Add a new employment entry

Open `src/content/employment.ts` and append an object to the
`employment` array. Set `current: true` and `end: null` for your
current job. The timeline on `/resume` and `/experience` updates
automatically.

## 7. Replace the résumé PDF

Copy your PDF to `public/files/resume.pdf`:

```sh
cp /path/to/your-resume.pdf public/files/resume.pdf
```

No code changes needed. The download filename follows
`profile.fullName` automatically.

## 8. Change images

Project screenshots live in `public/shots/`. Replace the files or add
new ones and reference them from `projects.ts` (`screenshots` array) using
paths like `'/shots/my-screenshot.png'`.

## 9. Build the production website

```sh
npm run build
```

This type-checks and writes the deployable site to `dist/`. The build
also emits `.gz` and `.br` compressed siblings next to every text
asset.

## 10. Preview the production build

```sh
npm run preview
```

Serves `dist/` locally (default `http://localhost:4173`) — an exact
preview of what visitors get.

## 11. Deploy updates

`dist/` is a plain static site. Upload it to any static host
(Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3, nginx…):

- **SPA fallback**: the host must serve `index.html` for unknown
  paths so direct links like `/projects/eitop` work. Examples:
  - *Netlify*: add a `_redirects` file with `/*  /index.html  200`
  - *Vercel*: `vercel.json` → `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`
  - *nginx*: `try_files $uri $uri/ /index.html;`
- **Caching**: files in `dist/assets/` are fingerprinted (hashed
  filenames) — cache them forever (`max-age=31536000, immutable`).
  `index.html` must always be revalidated (`no-cache`).
- **Compression**: `.gz`/`.br` siblings are pre-built. nginx users:
  `gzip_static on;` (and `brotli_static on;` with the brotli module).
- **`robots.txt` and `sitemap.xml`** ship from `public/`. The domain
  is set to `https://kendra0004.github.io` (GitHub Pages user site);
  if you ever move hosts, update all three files together
  (`index.html`, `robots.txt`, `sitemap.xml`).

After deploying, run `npm run build` again on the next content change
and re-upload `dist/`.

## 12. Troubleshooting

| Symptom | Fix |
|---|---|
| Blank page after editing content | Check the terminal for a TypeScript error — a missing comma or quote in `src/content/*.ts` stops the build. Fix and save. |
| `npm install` fails | Delete `node_modules` and `package-lock.json`, run `npm install` again. |
| Village page shows "Loading village…" forever | Open the browser console — a failed network request for a `.glb` file means `dist/` is incomplete; rebuild. |
| WebGL unavailable message | The visitor's browser has no WebGL — the site automatically falls back to the static portfolio pages. This is expected. |
| Changes to `profile.ts` don't show | Hard-refresh the page (`Ctrl+Shift+R`) — the browser may have cached the old build. |
| Resume button 404s | The PDF is not in `public/files/resume.pdf` yet (see §7). |
| `npm run build` fails with type errors | Run `npm run typecheck` to see the exact file and line. |
| Tests fail after an edit | `npm test` (unit) and `npm run e2e` (browser). Fix the content shape the test complains about. |

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local development server with hot reload |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | Browser tests (Playwright; starts the preview server itself) |
| `npm run typecheck` | TypeScript check only |
| `npm run lint` | Lint (Oxlint) |

## Project layout

```
src/content/      ← your content (edit these files)
src/portfolio/    ← conventional portfolio pages (don't edit for content)
src/village/      ← the 3D village (don't edit for content)
public/files/     ← résumé PDF goes here
public/shots/     ← project screenshots go here
docs/             ← content editing guide
e2e/              ← browser tests
```
