import { GraduationCap, Briefcase, Award } from 'lucide-react'
import type { TimelineEntry, TimelineKind } from '../../content/types'
import { formatDate, formatPeriod } from '../../lib/format'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

const kindIcon: Record<TimelineKind, typeof Briefcase> = {
  education: GraduationCap,
  employment: Briefcase,
  certification: Award,
  milestone: Award,
}

const kindLabel: Record<TimelineKind, string> = {
  education: 'Education',
  employment: 'Employment',
  certification: 'Certification',
  milestone: 'Milestone',
}

/** Shared chronological timeline — used by /resume, /experience and the station. */
export function TimelineList({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-ink-soft">No timeline entries yet — owner input required.</p>
  }

  return (
    <ol className="space-y-4">
      {entries.map((entry) => {
        const Icon = kindIcon[entry.kind]
        const date = entry.current
          ? formatPeriod(entry.date, null, true)
          : formatDate(entry.date)
        return (
          <li key={entry.id} className="flex gap-4 border-l-4 border-sakura pl-4">
            <span
              className="mt-1 flex size-8 shrink-0 items-center justify-center border-2 border-ink bg-washi"
              aria-hidden="true"
            >
              <Icon size={14} />
            </span>
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-soft">
                {kindLabel[entry.kind]} · {date}
              </p>
              <p className="font-semibold text-ink">{entry.title}</p>
              <p className="text-sm text-ink-soft">{entry.subtitle}</p>
              {entry.detail ? <p className="mt-1 text-sm text-ink-soft">{entry.detail}</p> : null}
              <PlaceholderBadge status={entry.contentStatus} />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
