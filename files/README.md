# Résumé download location

The site's **Resume** button (Village Hall → Career Timeline panel
header, the `/resume` page body and the Contact page) links to:

```
/files/resume.pdf
```

which resolves to **`public/files/resume.pdf`** in this repository.

## Adding the PDF (no code changes required)

1. Copy the résumé PDF into this folder as `resume.pdf`:

   ```sh
   cp /path/to/your-resume.pdf public/files/resume.pdf
   ```

2. Rebuild (`npm run build`) or restart the dev server.

The button already points at the right URL. The download filename is
derived from `profile.fullName` in `src/content/profile.ts`, so
renaming yourself in that file updates the filename automatically.

## Notes

- No placeholder or fake PDF ships with the code — the button is
  visible at all times. Until `resume.pdf` exists here the link has no
  real file behind it: a static host returns 404, while `vite preview`
  (and other SPA-rewrite hosts) may fall back to the app's HTML shell —
  either way nothing pretends a résumé was downloaded.
- Do not rename the file or change the URL in
  `src/portfolio/components/ResumeDownload.tsx` without updating both.
