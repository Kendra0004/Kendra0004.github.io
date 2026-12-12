import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { X, ArrowUpRight } from 'lucide-react'
import { SeasonSelector } from './components/SeasonSelector'
import { ResumeDownload } from '../portfolio/components/ResumeDownload'
import { villageLocations } from './locations'
import { AboutPage } from '../portfolio/pages/AboutPage'
import { EducationPage } from '../portfolio/pages/EducationPage'
import { ExperiencePage } from '../portfolio/pages/ExperiencePage'
import { ProjectsPage } from '../portfolio/pages/ProjectsPage'
import { ResumePage } from '../portfolio/pages/ResumePage'
import { ContactPage } from '../portfolio/pages/ContactPage'

/**
 * Editorial content overlay for the village: a calm paper panel over the
 * illustrated world (the camera holds on the selected building behind
 * it). Reuses the canonical portfolio page components — the same
 * content as the direct routes, never a duplicate copy. Each page
 * renders its own <h1>, which is the panel's focus target.
 */

const SECTION_COMPONENTS: Record<string, ComponentType> = {
  home: AboutPage,
  library: EducationPage,
  'tech-center': ExperiencePage,
  workshop: ProjectsPage,
  station: ResumePage,
  'post-office': ContactPage,
}

interface SectionPanelProps {
  locationId: string
  onClose: () => void
}

export function SectionPanel({ locationId, onClose }: SectionPanelProps) {
  const location = villageLocations.find((l) => l.id === locationId)
  const panelRef = useRef<HTMLDivElement>(null)

  // Enter animation: mount quiet, then reveal on the next frame.
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // Move focus to the section heading (the page's <h1>) when the panel opens.
  useEffect(() => {
    const heading = panelRef.current?.querySelector('h1')
    if (heading instanceof HTMLElement) {
      heading.setAttribute('tabindex', '-1')
      heading.focus()
    }
  }, [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    // Minimal focus trap: keep Tab inside the modal panel.
    const panel = panelRef.current
    if (!panel) return
    const focusables = panel.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement
    const heading = panel.querySelector('h1')
    if (event.shiftKey && (active === first || active === heading)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!location) return null
  const SectionComponent = SECTION_COMPONENTS[locationId]
  if (!SectionComponent) return null

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${location.name} — ${location.section}`}
      data-testid="section-panel"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-40 overflow-y-auto"
    >
      {/* Backdrop: the village stays visible, dimmed, behind the panel. */}
      <button
        type="button"
        aria-label="Close overlay"
        tabIndex={-1}
        className="fixed inset-0 cursor-default bg-[#241c2e]/55"
        onClick={onClose}
      />

      <div
        className={`relative mx-auto my-6 w-[min(46rem,calc(100%-2rem))] border-2 border-line bg-washi shadow-[6px_6px_0_rgba(58,47,40,0.35)] transition-all duration-200 motion-reduce:transition-none sm:my-10 ${
          shown ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b-2 border-line bg-washi px-5 py-4">
          <p className="w-full truncate text-xl sm:w-auto sm:text-2xl">{location.name}</p>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            {/* Village Hall puts the résumé download beside the season
                control, so the action stays reachable from the header. */}
            {locationId === 'station' ? <ResumeDownload /> : null}
            {/* Season control lives in the panel header while the panel
                is open: same HUD position, but inside the focus trap. */}
            <SeasonSelector />
            <button
              type="button"
              className="btn-pixel"
              aria-label="Close section"
              onClick={onClose}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="px-5 py-6 sm:px-8">
          {locationId === 'station' ? <ResumePage showDownload={false} /> : <SectionComponent />}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-line px-5 py-4 text-sm">
          <Link to={location.route} className="inline-flex items-center gap-1">
            Open full page
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          <button type="button" className="btn-pixel" onClick={onClose}>
            Return to the village
          </button>
        </footer>
      </div>
    </div>
  )
}
