import { Link, useLocation } from 'react-router-dom'
import { Trees } from 'lucide-react'

/**
 * Persistent Village ⇄ Portfolio switch.
 * In portfolio mode: link back to the village.
 * In village mode: rendered inside the village HUD (see VillageHud).
 */
export function ModeSwitch() {
  const { pathname } = useLocation()
  if (pathname === '/') return null

  return (
    <Link to="/" className="btn-pixel btn-pixel--primary shrink-0" aria-label="Enter Village mode">
      <Trees aria-hidden="true" size={14} />
      Village
    </Link>
  )
}
