/**
 * Route catalogue: single place that defines paths, titles, descriptions
 * and navigation labels. The router, the header nav, the sitemap generator
 * and the tests all consume this list.
 */

export interface RouteMeta {
  path: string
  title: string
  description: string
  /** Label shown in portfolio navigation; null for non-nav routes. */
  navLabel: string | null
}

export const SITE_NAME = 'Hoshimura'

export const routes: RouteMeta[] = [
  {
    path: '/',
    title: `${SITE_NAME} — Village Portfolio`,
    description:
      'Explore Hoshimura, a peaceful pixel-art village, or jump straight into the professional portfolio.',
    navLabel: 'Village',
  },
  {
    path: '/about',
    title: `About — ${SITE_NAME}`,
    description: 'Introduction, professional summary and background.',
    navLabel: 'About',
  },
  {
    path: '/resume',
    title: `Résumé — ${SITE_NAME}`,
    description: 'Downloadable résumé and career summary.',
    navLabel: 'Résumé',
  },
  {
    path: '/experience',
    title: `Experience — ${SITE_NAME}`,
    description: 'Professional employment history and achievements.',
    navLabel: 'Experience',
  },
  {
    path: '/education',
    title: `Education — ${SITE_NAME}`,
    description: 'Academic history, degrees and certifications.',
    navLabel: 'Education',
  },
  {
    path: '/projects',
    title: `Projects — ${SITE_NAME}`,
    description: 'Featured project portfolio with stacks and links.',
    navLabel: 'Projects',
  },
  {
    path: '/projects/:slug',
    title: `Project — ${SITE_NAME}`,
    description: 'Detailed project page.',
    navLabel: null,
  },
  {
    path: '/skills',
    title: `Skills — ${SITE_NAME}`,
    description: 'Technical skills grouped by category.',
    navLabel: 'Skills',
  },
  {
    path: '/achievements',
    title: `Achievements — ${SITE_NAME}`,
    description: 'Certifications and achievements.',
    navLabel: 'Achievements',
  },
  {
    path: '/contact',
    title: `Contact — ${SITE_NAME}`,
    description: 'Email, social links and contact form.',
    navLabel: 'Contact',
  },
]

/** Routes shown in the portfolio header nav, in order. */
export const navRoutes = routes.filter((r) => r.navLabel !== null)

export function findRoute(pathname: string): RouteMeta | undefined {
  if (pathname === '/') return routes[0]
  return routes.find((r) => {
    if (r.path === '/') return false
    if (r.path.includes(':')) {
      const prefix = r.path.slice(0, r.path.indexOf('/:'))
      return pathname.startsWith(`${prefix}/`) && pathname.slice(prefix.length + 1).length > 0
    }
    return r.path === pathname
  })
}
