import type { EducationEntry } from './types'

/**
 * NEEDS_OWNER_INPUT: degrees, institutions and dates are placeholders.
 * Known real facts from the brief: Bachelor of Science in Information
 * Technology and Master of Science in Information Technology — institutions,
 * dates and coursework still require owner input.
 */
export const education: EducationEntry[] = [
  {
    contentStatus: 'confirmed',
    id: 'msc-it',
    degree: 'Master of Science',
    field: 'Information Technology',
    institution: 'Minnesota State University Mankato',
    start: '2021',
    end: '2023',
    coursework: [],
    achievements: [],
  },
  {
    contentStatus: 'confirmed',
    id: 'bsc-it',
    degree: 'Bachelor of Science',
    field: 'Information Technology',
    institution: 'Minnesota State University Mankato',
    start: '2016',
    end: '2019',
    coursework: [],
    achievements: [],
  },
]
