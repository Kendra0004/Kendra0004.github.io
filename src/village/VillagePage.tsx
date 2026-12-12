import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Map,
  X,
  ChevronRight,
  User,
  GraduationCap,
  Briefcase,
  Wrench,
  Landmark,
  Mailbox,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { VillageCanvas3D } from './components/VillageCanvas3D'
import { detectWebGL } from './render/webgl'
import { WelcomeScreen } from './components/WelcomeScreen'
import { SeasonSelector } from './components/SeasonSelector'
import { SeasonProvider } from './season/SeasonProvider'
import { SectionPanel } from './SectionPanel'
import { villageLocations } from './locations'
import { GamesHud } from './games/GamesHud'
import {
  arrive,
  cancel,
  closeContent,
  createNavigation,
  returnEnd,
  selectLocation,
  type Navigation,
} from './navigation'
import { SITE_NAME, routes } from '../lib/routes'
import { usePageMeta } from '../lib/usePageMeta'

const locationIcons: Record<string, typeof User> = {
  home: User,
  library: GraduationCap,
  'tech-center': Briefcase,
  workshop: Wrench,
  station: Landmark,
  'post-office': Mailbox,
}

/** Reads ?section=<id> if it names a real village location. */
function locationIdFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get('section')
  return id && villageLocations.some((l) => l.id === id) ? id : null
}

/**
 * Illustrated portfolio homepage: the village landscape is the
 * navigation. Selecting a building flies the camera to it, then the
 * matching portfolio section opens as an editorial overlay. The URL
 * mirrors the open section (?section=…) so back/forward and direct
 * links behave predictably; the conventional routes stay canonical.
 */
function VillagePageInner() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  usePageMeta(pathname)

  const [menuOpen, setMenuOpen] = useState(false)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [nav, setNav] = useState<Navigation>(() =>
    createNavigation(locationIdFromSearch(search)),
  )

  /* Mini games: festival toggle. */
  const [festivalOn, setFestivalOn] = useState(false)
  const webgl = useMemo(() => detectWebGL(), [])

  const navRef = useRef(nav)
  useEffect(() => {
    navRef.current = nav
  })

  /* URL → state sync (back/forward buttons, direct links).
     Render-phase adjustment: the URL is the source of truth, so the
     state machine follows it as soon as the location changes. */
  const [lastSearch, setLastSearch] = useState(search)
  if (search !== lastSearch) {
    setLastSearch(search)
    setNav((current) => {
      const id = locationIdFromSearch(search)
      if (id) {
        if (
          (current.phase === 'contentOpen' || current.phase === 'transitioning') &&
          current.selected === id
        ) {
          return current
        }
        // Forward navigation / deep link / re-entry: start (or restart) the flight.
        if (current.phase === 'overview' || current.phase === 'returning') {
          return { phase: 'transitioning', selected: id }
        }
        return current // already flying to another building
      }
      if (current.phase === 'contentOpen') return closeContent(current)
      if (current.phase === 'transitioning') return cancel(current)
      return current
    })
  }

  /* Building selected → fly the camera, mirror it in the URL. */
  const handleSelect = useCallback(
    (id: string) => {
      const next = selectLocation(navRef.current, id)
      if (next === navRef.current) return // busy: no conflicting flights
      setNav(next)
      navigate({ search: `?section=${id}` })
    },
    [navigate],
  );

  /* Camera reached the building — content may open now. */
  const handleArrive = useCallback(() => {
    setNav((current) => arrive(current))
  }, [])

  /* Camera reached the overview again. */
  const handleReturnEnd = useCallback(() => {
    setNav((current) => returnEnd(current))
  }, [])

  /* Close the panel: retrace the URL and give focus back to the building. */
  const handleClose = useCallback(() => {
    const current = navRef.current
    if (current.phase !== 'contentOpen') return
    const id = current.selected
    setNav(closeContent(current))
    navigate({ search: '' })
    if (id) {
      requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>(`[data-building="${id}"]`)?.focus()
      })
    }
  }, [navigate])

  const panelOpen = nav.phase === 'contentOpen' && nav.selected !== null

  return (
    <div className="village-viewport relative w-full overflow-hidden">
      {/* Page-level welcome overlay — mounted ONCE, so opening or
          closing a content panel never re-shows it (Phase 4). */}
      <WelcomeScreen />
      <VillageCanvas3D
        phase={nav.phase}
        selectedId={nav.selected}
        hoverId={hoverId}
        onSelect={handleSelect}
        onHover={setHoverId}
        onArrive={handleArrive}
        onReturnEnd={handleReturnEnd}
        festivalOn={festivalOn}
      />

      {/* HUD: top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <span className="panel-pixel bg-paper/95 px-3 py-2 text-pixel text-sm text-ink">
            {SITE_NAME}
          </span>
          <GamesHud
            hidden={panelOpen}
            webgl={webgl}
            festivalOn={festivalOn}
            onToggleFestival={() => setFestivalOn((on) => !on)}
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            className="btn-pixel pointer-events-auto"
            aria-expanded={menuOpen}
            aria-controls="village-locations"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={14} aria-hidden="true" /> : <Map size={14} aria-hidden="true" />}
            Places
          </button>
          {/* While a section panel is open the selector moves into the
              panel header, so it stays inside the modal focus trap. */}
          {panelOpen ? null : <SeasonSelector />}
        </div>
      </div>

      {/* Accessible location menu — alternative to canvas interaction */}
      {menuOpen ? (
        <div
          id="village-locations"
          role="dialog"
          aria-label="Village locations"
          className="panel-pixel absolute right-3 top-16 z-30 max-h-[70vh] w-72 overflow-y-auto bg-paper p-3"
        >
          <h2 className="mb-3 text-sm">Places in the village</h2>
          <ul className="space-y-2">
            {villageLocations.map((location) => {
              const Icon = locationIcons[location.id] ?? ChevronRight
              return (
                <li key={location.id}>
                  <Link
                    to={location.route}
                    className="flex items-start gap-3 border-2 border-transparent p-2 hover:border-line hover:bg-washi"
                  >
                    <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-semibold text-ink">{location.name}</span>
                      <span className="block text-xs text-ink-soft">{location.hint}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>

          <h2 className="mb-2 mt-4 border-t-2 border-line pt-3 text-sm">More sections</h2>
          <ul className="space-y-2">
            <li>
              <Link
                to="/skills"
                className="flex items-start gap-3 border-2 border-transparent p-2 hover:border-line hover:bg-washi"
              >
                <Sparkles size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Skills</span>
                  <span className="block text-xs text-ink-soft">Technical skill groups.</span>
                </span>
              </Link>
            </li>
            <li>
              <Link
                to="/achievements"
                className="flex items-start gap-3 border-2 border-transparent p-2 hover:border-line hover:bg-washi"
              >
                <Trophy size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Achievements</span>
                  <span className="block text-xs text-ink-soft">Certifications and awards.</span>
                </span>
              </Link>
            </li>
          </ul>
        </div>
      ) : null}

      {/* HUD: bottom hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center p-3">
        <p className="panel-pixel bg-paper/95 px-3 py-2 text-xs text-ink-soft">
          Select a building to open its section — or open{' '}
          <span className="font-semibold text-ink">Places</span> for the full list.
        </p>
      </div>

      {/* Portfolio content, opened after the camera arrives */}
      {panelOpen && nav.selected ? (
        <SectionPanel locationId={nav.selected} onClose={handleClose} />
      ) : null}

      {/* Screen-reader route list */}
      <nav aria-label="Village locations (text alternative)" className="sr-only">
        <ul>
          {routes
            .filter((route) => route.path !== '/')
            .map((route) => (
              <li key={route.path}>
                <Link to={route.path}>{route.title}</Link>
              </li>
            ))}
        </ul>
      </nav>
    </div>
  )
}

/**
 * The village page. Wraps the whole page in the season state so the
 * selector and every environment component share one selection.
 */
export function VillagePage() {
  return (
    <SeasonProvider>
      <VillagePageInner />
    </SeasonProvider>
  )
}
