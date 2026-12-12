import { useEffect, useRef, useState } from 'react'
import { Flower, Sun, Leaf, Snowflake } from 'lucide-react'
import { SEASONS, SEASON_META, type Season } from '../season/seasonTypes'
import { useSeason } from '../season/seasonHooks'

const ICONS: Record<Season, typeof Flower> = {
  spring: Flower,
  summer: Sun,
  autumn: Leaf,
  winter: Snowflake,
}

/**
 * Compact Seasons button + small selection menu.
 * Accessible: button exposes the current season, the menu is a
 * role="menu" of menuitemradio options, Escape closes, arrow keys
 * move the highlight. Does not intercept canvas clicks (the button
 * and menu sit in the HUD layer above the canvas).
 */
export function SeasonSelector() {
  const { target, setSeason } = useSeason()
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])

  // Move DOM focus to the active option when the menu opens.
  useEffect(() => {
    if (open) optionRefs.current[SEASONS.indexOf(target)]?.focus()
  }, [open, target])

  useEffect(() => {
    if (!open) return
    const focusOption = (i: number) => {
      setHighlight(i)
      optionRefs.current[i]?.focus()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        rootRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        focusOption((highlight + 1) % SEASONS.length)
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        focusOption((highlight - 1 + SEASONS.length) % SEASONS.length)
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, highlight])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="btn-pixel"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setHighlight(SEASONS.indexOf(target))
          setOpen((o) => !o)
        }}
      >
        <Icon season={target} size={14} aria-hidden="true" />
        {SEASON_META[target].label}
      </button>

      {open ? (
        <div role="menu" aria-label="Season" className="panel-pixel absolute right-3 top-16 z-50 w-44 p-2">
          {SEASONS.map((id, i) => {
            const Icon = ICONS[id]
            return (
              <button
                key={id}
                ref={(el) => {
                  optionRefs.current[i] = el
                }}
                type="button"
                role="menuitemradio"
                aria-checked={id === target}
                tabIndex={i === highlight ? 0 : -1}
                className={
                  'flex w-full items-center gap-2 px-2 py-1 text-left text-sm ' +
                  (id === target ? 'bg-washi font-semibold text-ink' : 'text-ink')
                }
                onClick={() => {
                  setSeason(id)
                  setOpen(false)
                }}
                onMouseEnter={() => setHighlight(i)}
              >
                <Icon size={14} aria-hidden="true" />
                {SEASON_META[id].label}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function Icon({ season, size }: { season: Season; size: number }) {
  const I = ICONS[season]
  return <I size={size} aria-hidden="true" />
}
