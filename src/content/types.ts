/**
 * Central portfolio data types.
 *
 * RULES:
 * - Both Village Mode and Portfolio Mode consume these types via `src/content`.
 * - Nothing in `src/village` or `src/portfolio` may redefine this shape.
 * - Every record carries a `contentStatus`. `placeholder` means the owner has
 *   not supplied the real value yet — UI must badge it, never present it as fact.
 * - Never invent personal details, dates, employers, results or certifications.
 */

export type ContentStatus = 'placeholder' | 'confirmed'

/** Marker interface shared by all owner-editable records. */
export interface ContentRecord {
  contentStatus: ContentStatus
}

export interface Profile extends ContentRecord {
  fullName: string
  headline: string
  tagline: string
  summary: string
  aboutParagraphs: string[]
  interests: string[]
  objectives: string[]
  /** Relative URL to a downloadable résumé file, or null when not supplied. */
  resumeUrl: string | null
  location: string | null
}

export interface EducationEntry extends ContentRecord {
  id: string
  degree: string
  field: string
  institution: string
  start: string
  end: string | null
  coursework: string[]
  achievements: string[]
}

export interface EmploymentEntry extends ContentRecord {
  id: string
  employer: string
  position: string
  start: string
  end: string | null
  current: boolean
  responsibilities: string[]
  technologies: string[]
  achievements: string[]
}

export type ProjectStatus = 'concept' | 'in-progress' | 'complete'

export interface Project extends ContentRecord {
  slug: string
  name: string
  tagline: string
  description: string
  status: ProjectStatus
  featured: boolean
  stack: string[]
  repositoryUrl: string | null
  documentationUrl: string | null
  demoUrl: string | null
  /** Local asset paths under /public, e.g. "/shots/eitop-dashboard.png". */
  screenshots: string[]
  architectureNotes: string | null
  highlights: string[]
}

export interface SkillGroup extends ContentRecord {
  category: string
  skills: string[]
}

export interface Certification extends ContentRecord {
  id: string
  name: string
  issuer: string
  date: string
  credentialUrl: string | null
}

export type SocialKind = 'github' | 'linkedin' | 'email' | 'web' | 'other'

export interface SocialLink extends ContentRecord {
  id: string
  label: string
  url: string
  kind: SocialKind
}

export type TimelineKind =
  | 'education'
  | 'employment'
  | 'certification'
  | 'milestone'

/** Derived record — assembled from the other collections, never authored twice. */
export interface TimelineEntry {
  id: string
  kind: TimelineKind
  date: string
  title: string
  subtitle: string
  detail: string
  /** True when the underlying record is ongoing (employment "current"). */
  current: boolean
  contentStatus: ContentStatus
}

export interface PortfolioData {
  profile: Profile
  education: EducationEntry[]
  employment: EmploymentEntry[]
  projects: Project[]
  skills: SkillGroup[]
  certifications: Certification[]
  social: SocialLink[]
}
