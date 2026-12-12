/** Current year for footers — import from lib, keeps component files pure. */
export const CURRENT_YEAR = new Date().getFullYear()

/** Formats stored date strings ("YYYY" or "YYYY-MM") for display. */
export function formatDate(value: string): string {
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value)
  if (!match) return value
  const [, year, month] = match
  if (!month) return year
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ]
  const index = Number(month) - 1
  return monthNames[index] ? `${monthNames[index]} ${year}` : year
}

/** "Jan 2021 — Present" style range. */
export function formatPeriod(start: string, end: string | null, current = false): string {
  const from = formatDate(start)
  const to = current ? 'Present' : end ? formatDate(end) : ''
  return to ? `${from} — ${to}` : from
}
