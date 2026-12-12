import { describe, expect, it } from 'vitest'
import { findRoute, navRoutes, routes, SITE_NAME } from './routes'

describe('route catalogue', () => {
  it('defines every required portfolio route', () => {
    const paths = routes.map((r) => r.path)
    expect(paths).toEqual(
      expect.arrayContaining([
        '/',
        '/about',
        '/resume',
        '/experience',
        '/education',
        '/projects',
        '/projects/:slug',
        '/skills',
        '/achievements',
        '/contact',
      ]),
    )
  })

  it('has unique paths and page-specific titles', () => {
    const paths = routes.map((r) => r.path)
    expect(new Set(paths).size).toBe(paths.length)
    const titles = routes.map((r) => r.title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('names the site in every sub-page title', () => {
    for (const route of routes.filter((r) => r.path !== '/')) {
      expect(route.title).toContain(SITE_NAME)
      expect(route.description.length).toBeGreaterThan(20)
    }
  })

  it('exposes navigation routes with labels', () => {
    expect(navRoutes.length).toBeGreaterThan(5)
    for (const route of navRoutes) {
      expect(route.navLabel).toBeTruthy()
    }
  })

  it('resolves exact and parameterised paths', () => {
    expect(findRoute('/')?.path).toBe('/')
    expect(findRoute('/about')?.path).toBe('/about')
    expect(findRoute('/projects/eitop')?.path).toBe('/projects/:slug')
    expect(findRoute('/definitely/not/here')).toBeUndefined()
  })
})
