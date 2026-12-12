import { useReducedMotion } from '../../state/useReducedMotion'

/**
 * HUD for the lantern festival: an icon-only 🏮 toggle (44 px
 * touch target) next to the site badge in the left HUD column.
 * Hidden while a section panel is open or without a canvas
 * (no WebGL = no lanterns to light).
 */
export interface GamesHudProps {
  /** A section panel owns the screen — games hide inside its trap. */
  hidden: boolean
  /** WebGL availability — no canvas means no lanterns to light. */
  webgl: boolean
  festivalOn: boolean
  onToggleFestival: () => void
}

export function GamesHud({
  hidden,
  webgl,
  festivalOn,
  onToggleFestival,
}: GamesHudProps) {
  const reduced = useReducedMotion()
  if (hidden || !webgl || reduced) return null

  return (
    <button
      type="button"
      data-testid="festival-toggle"
      aria-label="Lantern festival"
      aria-pressed={festivalOn}
      className="btn-pixel min-h-11 min-w-11 justify-center"
      style={festivalOn ? { background: 'var(--color-washi)', boxShadow: 'inset 2px 2px 0 var(--color-ink)' } : undefined}
      onClick={onToggleFestival}
    >
      <span aria-hidden="true">🏮</span>
    </button>
  )
}
