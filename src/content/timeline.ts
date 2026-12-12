import type {
  ContentStatus,
  EducationEntry,
  EmploymentEntry,
  Certification,
  TimelineEntry,
} from './types'

/**
 * Timeline for the Village Hall (Career Timeline) and the résumé page.
 * DERIVED from education, employment and certifications — never authored
 * separately, so the two interfaces cannot drift apart.
 */

function statusOf(...records: ContentStatus[]): ContentStatus {
  return records.every((s) => s === 'confirmed') ? 'confirmed' : 'placeholder'
}

export function buildTimeline(
  education: EducationEntry[],
  employment: EmploymentEntry[],
  certifications: Certification[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...education.map<TimelineEntry>((e) => ({
      id: `edu-${e.id}`,
      kind: 'education',
      date: e.start,
      title: `${e.degree} in ${e.field}`,
      subtitle: e.institution,
      detail: e.coursework.join(' · '),
      current: false,
      contentStatus: e.contentStatus,
    })),
    ...employment.map<TimelineEntry>((e) => ({
      id: `emp-${e.id}`,
      kind: 'employment',
      date: e.start,
      title: e.position,
      subtitle: e.employer,
      detail: e.responsibilities[0] ?? '',
      current: e.current,
      contentStatus: e.contentStatus,
    })),
    ...certifications.map<TimelineEntry>((c) => ({
      id: `cert-${c.id}`,
      kind: 'certification',
      date: c.date,
      title: c.name,
      subtitle: c.issuer,
      detail: '',
      current: false,
      contentStatus: statusOf(c.contentStatus),
    })),
  ]

  // Chronological, newest first. Dates are strings ("YYYY" or "YYYY-MM");
  // lexicographic order matches chronological order for that format.
  return entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
}
