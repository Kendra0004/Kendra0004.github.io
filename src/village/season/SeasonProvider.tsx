import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_SEASON,
  SEASON_STORAGE_KEY,
  SEASONS,
  type Season,
} from './seasonTypes'
import { SEASON_CONFIG } from './seasonConfig'
import { SeasonContext, type SeasonTransition } from './seasonHooks'
import { getReducedMotion } from '../../state/useReducedMotion'

function loadInitialSeason(): Season {
  try {
    const stored = localStorage.getItem(SEASON_STORAGE_KEY)
    if (stored && (SEASONS as readonly string[]).includes(stored)) return stored as Season
  } catch {
    /* localStorage unavailable — default */
  }
  return DEFAULT_SEASON
}

/**
 * Owns the selected season for the whole village: persists it to
 * localStorage and drives the ~1.2 s colour-blend transition between
 * seasons. Reduced motion skips the blend and switches instantly.
 */
export function SeasonProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<Season>(loadInitialSeason)
  const [transition, setTransition] = useState<SeasonTransition | null>(null)
  const transitionRef = useRef<SeasonTransition | null>(null)
  const startRef = useRef(0)
  const reduced = getReducedMotion()

  // Keep the interval's view of the transition in sync after commit.
  useEffect(() => {
    transitionRef.current = transition
  }, [transition])

  // Persist the selected season.
  useEffect(() => {
    try {
      localStorage.setItem(SEASON_STORAGE_KEY, target)
    } catch {
      /* ignore */
    }
  }, [target])

  // Drive the transition progress from a single stable interval.
  useEffect(() => {
    const iv = setInterval(() => {
      const tr = transitionRef.current
      if (!tr) return
      const t = Math.min(1, (Date.now() - startRef.current) / SEASON_CONFIG[tr.to].transitionMs)
      setTransition({ ...tr, t })
      if (t >= 1) {
        setTarget(tr.to)
        setTransition(null)
      }
    }, 50)
    return () => clearInterval(iv)
  }, [])

  const setSeason = useCallback(
    (season: Season) => {
      if (season === target) return
      if (reduced || SEASON_CONFIG[season].transitionMs === 0) {
        setTarget(season)
        return
      }
      startRef.current = Date.now()
      setTransition({ from: target, to: season, t: 0 })
    },
    [target, reduced],
  )

  const value = useMemo(() => ({ target, transition, setSeason }), [target, transition, setSeason])

  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>
}
