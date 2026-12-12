import type { ContentStatus } from '../content/types'

/** Badges records the owner has not yet supplied real values for. */
export function PlaceholderBadge({ status }: { status: ContentStatus }) {
  if (status === 'confirmed') return null
  return (
    <span
      className="inline-block border-2 border-lantern bg-lantern/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-ink"
      title="This content is placeholder text pending owner input"
    >
      Placeholder
    </span>
  )
}
