import { useState, useSyncExternalStore } from 'react'
import { settingsStore, useSettings } from './settings'

function createSystemQuery(): MediaQueryList {
  return window.matchMedia('(prefers-reduced-motion: reduce)')
}

function subscribeToQuery(query: MediaQueryList) {
  return (onChange: () => void) => {
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }
}

/**
 * Effective reduced-motion flag: 'auto' follows the system preference,
 * the override wins when set.
 */
export function useReducedMotion(): boolean {
  const settings = useSettings()
  const [query] = useState(createSystemQuery)
  const systemPrefers = useSyncExternalStore(
    subscribeToQuery(query),
    () => query.matches,
    () => false,
  )

  switch (settings.reducedMotionOverride) {
    case 'on':
      return true
    case 'off':
      return false
    default:
      return systemPrefers
  }
}

/** Resolves the current settings synchronously (for non-React code). */
export function getReducedMotion(): boolean {
  const settings = settingsStore.get()
  if (settings.reducedMotionOverride === 'on') return true
  if (settings.reducedMotionOverride === 'off') return false
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
