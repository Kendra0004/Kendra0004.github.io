import { NavLink, Outlet, Link } from 'react-router-dom'
import { navRoutes, SITE_NAME } from '../lib/routes'
import { CURRENT_YEAR } from '../lib/format'

/** Header nav excludes the village route — the ModeSwitch covers it. */
const headerRoutes = navRoutes.filter((r) => r.path !== '/')
import { ModeSwitch } from '../ui/ModeSwitch'
import { usePageMeta } from '../lib/usePageMeta'
import { useLocation } from 'react-router-dom'

/**
 * Shell for all portfolio routes: skip link, persistent nav with the
 * Village switch, main content, footer. Deliberately static — no
 * animation in professional mode.
 */
export function PortfolioLayout() {
  const { pathname } = useLocation()
  usePageMeta(pathname)

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="btn-pixel absolute left-2 top-2 z-50 -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>

      <header className="border-b-2 border-line bg-washi">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link to="/" className="text-pixel text-base text-ink no-underline hover:text-ink">
            {SITE_NAME}
          </Link>

          <nav aria-label="Portfolio" className="order-3 w-full md:order-none md:w-auto md:flex-1">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {headerRoutes.map((route) => (
                <li key={route.path}>
                  <NavLink
                    to={route.path}
                    end={route.path === '/'}
                    className={({ isActive }) =>
                      `text-sm no-underline ${isActive ? 'font-semibold text-ink underline decoration-sakura-deep decoration-2 underline-offset-4' : 'text-ink-soft hover:text-ink'}`
                    }
                  >
                    {route.navLabel}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <ModeSwitch />
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <Outlet />
      </main>

      <footer className="border-t-2 border-line bg-washi">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-ink-soft">
          <span>
            © {CURRENT_YEAR} {SITE_NAME}
          </span>
          <Link to="/" className="text-sm">
            Return to the village
          </Link>
        </div>
      </footer>
    </div>
  )
}
