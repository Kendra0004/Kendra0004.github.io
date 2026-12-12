import type { PortfolioData } from './types'
import { profile } from './profile'
import { education } from './education'
import { employment } from './employment'
import { projects } from './projects'
import { skills } from './skills'
import { certifications } from './certifications'
import { social } from './social'
import { buildTimeline } from './timeline'

/**
 * Single source of truth for all portfolio content.
 * Village locations and portfolio routes both import from here.
 */
export const portfolio: PortfolioData = {
  profile,
  education,
  employment,
  projects,
  skills,
  certifications,
  social,
}

export const timeline = buildTimeline(education, employment, certifications)

export function getProject(slug: string): PortfolioData['projects'][number] | undefined {
  return portfolio.projects.find((p) => p.slug === slug)
}

export type { PortfolioData } from './types'
