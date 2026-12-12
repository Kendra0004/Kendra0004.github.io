# Content Editing Guide

Everything personal on this site lives in **`src/content/`**. This
guide shows exactly what to edit for each common task. Basic
TypeScript knowledge is enough — you are editing plain objects with
`key: value` pairs. No React, no Three.js.

**Rule of thumb:** if you are editing anything outside `src/content/`
(and `public/` for files), you are probably in the wrong place.

---

## The one rule: `contentStatus`

Every record has a `contentStatus` field:

```ts
contentStatus: 'placeholder',  // not real yet — shows a "Placeholder" badge
contentStatus: 'confirmed',    // real, verified information
```

Never invent employers, degrees, dates or certifications. Leave
`placeholder` until you have the real information, then flip it to
`'confirmed'`.

---

## Change your name / headline / summary

**File:** `src/content/profile.ts`

```ts
export const profile: Profile = {
  contentStatus: 'confirmed',
  fullName: 'Your Real Name',
  headline: 'Your Job Title',
  tagline: 'One short line under your name.',
  summary: 'A short professional summary shown on the résumé page.',
  aboutParagraphs: [
    'First paragraph of your about page.',
    'Second paragraph.',
  ],
  interests: ['Hiking', 'Open source'],
  objectives: ['Your career objective.'],
  resumeUrl: null,   // leave null — the button uses /files/resume.pdf
  location: 'Your City',
}
```

That's it — your name appears in the header, about page and the
résumé download filename automatically.

---

## Add a work entry

**File:** `src/content/employment.ts`

```ts
export const employment: EmploymentEntry[] = [
  // …existing entries…
  {
    contentStatus: 'confirmed',
    id: 'job-2',                      // unique id, no spaces
    employer: 'Company Name',
    position: 'Your Title',
    start: '2023-04',                 // YYYY-MM
    end: null,                        // null = current job
    current: true,                    // true only for your current job
    responsibilities: [
      'What you did — one bullet per line.',
      'Another responsibility.',
    ],
    technologies: ['TypeScript', 'React'],
    achievements: ['Optional measurable achievement.'],
  },
]
```

The timeline on `/resume`, `/experience` and the Village Hall career
panel updates automatically.

---

## Add an education entry

**File:** `src/content/education.ts`

```ts
{
  contentStatus: 'confirmed',
  id: 'msc-it',                       // unique id
  degree: 'Master of Science',
  field: 'Information Technology',
  institution: 'University Name',
  start: '2021',
  end: '2023',
  coursework: ['Course 1', 'Course 2'],
  achievements: ['Optional honour.'],
}
```

---

## Add a project

**File:** `src/content/projects.ts`

```ts
{
  contentStatus: 'confirmed',
  slug: 'my-project',                 // URL: /projects/my-project
  name: 'My Project',
  tagline: 'One-line description.',
  description: 'Longer description — paragraphs are fine.',
  status: 'complete',                 // 'complete' | 'in-progress' | 'concept'
  featured: false,                    // true = shown on the home grid
  stack: ['React', 'TypeScript'],
  repositoryUrl: 'https://github.com/you/repo', // or null
  documentationUrl: null,                       // or null
  demoUrl: 'https://example.com',               // or null
  screenshots: ['/shots/screenshot.png'],       // files in public/shots/
  architectureNotes: null,                      // optional long-form note
  highlights: ['Optional bullet shown on the card.'],
},
```

Screenshots: drop PNG/JPG files into `public/shots/` and reference
them as `'/shots/your-file.png'`.

---

## Update skills

**File:** `src/content/skills.ts`

```ts
{
  contentStatus: 'confirmed',
  category: 'Frontend',
  skills: ['React', 'TypeScript', 'Vite'],
},
```

Add a new group by appending another object with a new `category`.

---

## Add a certification

**File:** `src/content/certifications.ts` (currently an empty array)

```ts
export const certifications: Certification[] = [
  {
    contentStatus: 'confirmed',
    id: 'cert-1',
    name: 'Certification Name',
    issuer: 'Issuing Organisation',
    date: '2024-06',                  // or 'YYYY'
    credentialUrl: 'https://…',       // or null
  },
]
```

---

## Update social links

**File:** `src/content/social.ts`

```ts
{
  contentStatus: 'confirmed',
  id: 'linkedin',                     // unique id
  kind: 'linkedin',                   // 'github' | 'linkedin' | 'email' | 'web' | 'other'
  label: 'LinkedIn',
  url: 'https://www.linkedin.com/in/you',
},
```

---

## Replace the résumé PDF

Copy the file — no code changes:

```sh
cp /path/to/your-resume.pdf public/files/resume.pdf
```

Details: `public/files/README.md`.

---

## Change the order of timeline entries

The timeline is **derived** from education + employment +
certifications, sorted newest-first. You don't edit `timeline.ts` for
ordinary changes — edit the source entries instead.

---

## Common mistakes

| Mistake | Result | Fix |
|---|---|---|
| Missing comma between entries | Red squiggle / build error | Add `,` after the closing `}` of each entry |
| Duplicate `id` or `slug` | Test failure (`content.test.ts`) | Make each id/slug unique |
| Single quotes inside a single-quoted string | Syntax error | Use double quotes inside, e.g. `"it's fine"` |
| Editing a component to change text | Works but fragile | Move the text into `src/content/` instead |
| Inventing a date/employer | Misleading site | Leave `placeholder` until verified |

---

## Verify your changes

```sh
npm run dev       # see it live with hot reload
npm test          # content sanity tests
npm run build     # make sure the production build still works
```
