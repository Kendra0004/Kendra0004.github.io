import { expect, test } from '@playwright/test'

const portfolioRoutes = [
  { path: '/about', heading: 'About' },
  { path: '/resume', heading: 'Résumé' },
  { path: '/experience', heading: 'Experience' },
  { path: '/education', heading: 'Education' },
  { path: '/projects', heading: 'Projects' },
  { path: '/skills', heading: 'Skills' },
  { path: '/achievements', heading: 'Achievements' },
  { path: '/contact', heading: 'Contact' },
]

test.describe('routes', () => {
  for (const route of portfolioRoutes) {
    test(`${route.path} renders its heading and title`, async ({ page }) => {
      await page.goto(route.path)
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
      await expect(page).toHaveTitle(new RegExp(route.heading.replace('é', 'é')))
      await expect(page).toHaveTitle(/Hoshimura/)
    })
  }

  test('unknown routes show the not-found page', async ({ page }) => {
    await page.goto('/no-such-place')
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  })
})

test.describe('village mode', () => {
  test('home renders the village canvas without a redundant Portfolio button', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('img')).toBeVisible()
    // The top-bar Portfolio button was removed in Phase 3.3 — every
    // portfolio route stays reachable through the Places menu.
    await expect(page.getByTestId('mode-switch-portfolio')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Portfolio' })).toHaveCount(0)
    await expect(page).toHaveTitle(/Hoshimura/)
  })

  test('places menu links every building to its portfolio route', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Places' }).click()
    const dialog = page.getByRole('dialog', { name: 'Village locations' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('link', { name: /My Home/ })).toHaveAttribute('href', '/about')
    await expect(dialog.getByRole('link', { name: /Village Library/ })).toHaveAttribute(
      'href',
      '/education',
    )
    await expect(dialog.getByRole('link', { name: /Post Office/ })).toHaveAttribute('href', '/contact')
  })

  test('places menu navigates village → portfolio → village', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Places' }).click()
    const dialog = page.getByRole('dialog', { name: 'Village locations' })
    await dialog.getByRole('link', { name: /My Home/ }).click()
    await expect(page).toHaveURL(/\/about$/)
    await page.getByRole('link', { name: 'Village' }).first().click()
    await expect(page.getByRole('img')).toBeVisible()
  })
})

test.describe('content', () => {
  test('project detail page shows the featured EITOP project', async ({ page }) => {
    await page.goto('/projects/eitop')
    await expect(page.getByRole('heading', { name: 'EITOP' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Repository/ })).toHaveAttribute(
      'href',
      /github\.com/,
    )
  })

  test('contact form opens a real Gmail compose instead of faking success', async ({ page }) => {
    // Capture the compose URL deterministically (no popup/network flake).
    await page.addInitScript(() => {
      ;(window as any).__openedUrls = []
      window.open = ((url: string) => {
        ;(window as any).__openedUrls.push(String(url))
        return null
      }) as typeof window.open
    })
    await page.goto('/contact')
    await page.getByLabel('Name').fill('Visitor')
    await page.getByLabel('Email').fill('visitor@example.com')
    await page.getByLabel('Message').fill('Hello from the smoke test!')
    await page.getByRole('button', { name: /Email Me/ }).click()

    // The button opened Gmail with To/Subject/body pre-filled…
    const urls: string[] = await page.evaluate(() => (window as any).__openedUrls)
    expect(urls).toHaveLength(1)
    expect(urls[0]).toContain('https://mail.google.com/mail/')
    // URLSearchParams encodes spaces as '+' — normalise before decoding.
    const decoded = decodeURIComponent(urls[0].replace(/\+/g, ' '))
    expect(decoded).toMatch(/to=.*@/) // a real recipient address
    expect(decoded).toContain('Name: Visitor')
    expect(decoded).toContain('Hello from the smoke test!')

    // …and the page only ever claims "opened", never "sent".
    await expect(page.getByText(/gmail compose opened/i)).toBeVisible()
    await expect(page.getByText(/message sent/i)).toHaveCount(0)
  })

  test('contact form shows validation errors when empty', async ({ page }) => {
    await page.goto('/contact')
    await page.getByRole('button', { name: /Email Me/ }).click()
    await expect(page.getByRole('alert')).toHaveCount(3)
  })
})

test.describe('accessibility basics', () => {
  test('portfolio pages have a skip link and main landmark', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#main',
    )
    await expect(page.getByRole('main')).toBeVisible()
  })

  test('village places menu is keyboard reachable', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Places' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Village locations' })).toBeVisible()
  })
})

test.describe('seasons', () => {
  const seasonButton = () => /^(spring|summer|autumn|winter)$/i

  test('season selector switches the season and persists it across routes', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: seasonButton() }).click()
    await page.getByRole('menuitemradio', { name: /^winter$/i }).click()
    // The menu closes and the button reflects the new season
    // (the ~1.2 s transition may still be blending).
    await expect(page.getByRole('button', { name: /^winter$/i })).toBeVisible()
    await expect(page.getByRole('menu')).toBeHidden()

    // Round-trip through a portfolio route: the season survives.
    await page.goto('/resume')
    await expect(page.getByRole('heading', { name: 'Résumé' })).toBeVisible()
    await page.goto('/')
    await expect(page.getByRole('button', { name: /^winter$/i })).toBeVisible()
  })

  test('season selector stays usable while a building panel is open', async ({ page }) => {
    await page.goto('/?section=library')
    const dialog = page.getByRole('dialog', { name: /Village Library/i })
    await expect(dialog).toBeVisible()

    // The selector relocates into the panel header — inside the trap.
    const button = page.getByRole('button', { name: seasonButton() })
    await expect(button).toBeVisible()
    await button.click()
    await page.getByRole('menuitemradio', { name: /^autumn$/i }).click()
    await expect(page.getByRole('button', { name: /^autumn$/i })).toBeVisible()
    await expect(page.getByRole('menu')).toBeHidden()

    // Closing the panel brings the HUD selector back, season intact.
    await page.getByRole('button', { name: /Close section/i }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: /^autumn$/i })).toBeVisible()
  })

  test('season menu is keyboard operable and returns focus on Escape', async ({ page }) => {
    await page.goto('/')
    const button = page.getByRole('button', { name: seasonButton() })
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu', { name: /season/i })).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(button).toBeFocused()
  })
})

test.describe('village camera navigation', () => {
  test('village fills the entire viewport with no page scroll', async ({ page }) => {
    await page.goto('/')
    const canvas = page.locator('canvas')
    // The 3D renderer sizes the backing store after mount — wait until
    // the canvas matches the viewport before asserting geometry.
    const vp = page.viewportSize()!
    await expect
      .poll(
        async () => {
          const box = await canvas.boundingBox()
          return box ? `${Math.round(box.width)}x${Math.round(box.height)}` : 'none'
        },
        { timeout: 15_000 },
      )
      .toBe(`${vp.width}x${vp.height}`)
    const box = await canvas.boundingBox()
    expect(box).not.toBeNull()
    // Full-bleed: the canvas covers the viewport exactly.
    expect(Math.round(box!.x)).toBe(0)
    expect(Math.round(box!.y)).toBe(0)
    expect(Math.round(box!.width)).toBe(vp.width)
    expect(Math.round(box!.height)).toBe(vp.height)
    // No scrollbars on the village overview.
    const overflow = await page.evaluate(() => {
      const de = document.scrollingElement!
      return { x: de.scrollWidth - innerWidth, y: de.scrollHeight - innerHeight }
    })
    expect(overflow.x).toBeLessThanOrEqual(0)
    expect(overflow.y).toBeLessThanOrEqual(0)
    await expect(canvas).toHaveAttribute('data-state', 'overview')
  })

  test('selecting a building flies the camera, then opens its section', async ({ page }) => {
    // Record every (state, panel) DOM combination in order — polling
    // assertions can't reliably catch a 1.1 s transient under parallel
    // load, but the timeline proves the invariant deterministically:
    // the panel must never exist while the camera is transitioning.
    await page.addInitScript(() => {
      const w = window as Window & { __villageTimeline?: string[] }
      w.__villageTimeline = []
      const record = () => {
        const c = document.querySelector('canvas')
        const state = c?.dataset.state ?? '-'
        const panel = document.querySelectorAll('[data-testid="section-panel"]').length
        const entry = `${state}|${panel}`
        const t = w.__villageTimeline!
        if (t[t.length - 1] !== entry) t.push(entry)
      }
      record()
      const attach = () => {
        try {
          new MutationObserver(record).observe(document.documentElement, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['data-state'],
          })
        } catch {
          document.addEventListener('DOMContentLoaded', attach, { once: true })
        }
      }
      attach()
    })
    await page.goto('/')
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-state', 'overview')

    await page.locator('[data-building="library"]').click()

    // …and content opens only once the camera arrives.
    await expect(canvas).toHaveAttribute('data-state', 'contentOpen', { timeout: 5000 })
    await expect(page).toHaveURL(/section=library/)
    const panel = page.getByTestId('section-panel')
    await expect(panel.getByRole('heading', { level: 1, name: 'Education' })).toBeVisible()

    // Timeline proof: the flight really happened, and the panel first
    // appeared only in the contentOpen phase — never mid-transition.
    const timeline = await page.evaluate(
      () => (window as Window & { __villageTimeline?: string[] }).__villageTimeline ?? [],
    )
    expect(timeline).toContain('transitioning|0')
    const firstPanelEntry = timeline.findIndex((entry) => entry.endsWith('|1'))
    expect(firstPanelEntry).toBeGreaterThan(-1)
    expect(timeline[firstPanelEntry].startsWith('contentOpen')).toBe(true)

    // Close → camera returns to the overview.
    await panel.getByRole('button', { name: 'Close section' }).click()
    await expect(canvas).toHaveAttribute('data-state', 'overview', { timeout: 5000 })
    await expect(panel).toHaveCount(0)
    await expect(page).not.toHaveURL(/section=/)
  })

  test('deep link opens the section directly over the focused building', async ({ page }) => {
    await page.goto('/?section=workshop')
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-state', 'contentOpen')
    await expect(
      page.getByTestId('section-panel').getByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeVisible()
    await expect(page.getByRole('heading', { name: 'EITOP' })).toBeVisible()
  })

  test('browser back closes the open section and returns to the village', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-building="post-office"]').click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'contentOpen', {
      timeout: 5000,
    })
    await expect(page).toHaveURL(/section=post-office/)

    await page.goBack()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview', {
      timeout: 5000,
    })
    await expect(page.getByTestId('section-panel')).toHaveCount(0)
    await expect(page).not.toHaveURL(/section=/)
  })

  test('buildings are keyboard accessible: Tab + Enter opens the section', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-building="station"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'contentOpen', {
      timeout: 5000,
    })
    await expect(
      page.getByTestId('section-panel').getByRole('heading', { level: 1, name: 'Résumé' }),
    ).toBeVisible()
  })

  test('Escape closes the open section', async ({ page }) => {
    await page.goto('/?section=home')
    await expect(page.getByTestId('section-panel')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview', {
      timeout: 5000,
    })
    await expect(page.getByTestId('section-panel')).toHaveCount(0)
  })
})

test.describe('3D prototype', () => {
  test('reduced motion snaps the camera and still opens the content', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-state', 'overview')

    await page.locator('[data-building="library"]').click()
    // No flight: content opens almost immediately (one frame + render).
    await expect(page.getByTestId('section-panel')).toBeVisible({ timeout: 2000 })
    await expect(canvas).toHaveAttribute('data-state', 'contentOpen', { timeout: 2000 })
    await expect(page).toHaveURL(/section=library/)

    // Closing snaps back to the overview just as fast.
    await page.getByRole('button', { name: 'Close section' }).click()
    await expect(canvas).toHaveAttribute('data-state', 'overview', { timeout: 2000 })
    await expect(page).not.toHaveURL(/section=/)
  })

  test('WebGL fallback keeps every building selectable', async ({ page }) => {
    // Force WebGL detection to fail before any script runs.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(HTMLCanvasElement.prototype as any).getContext = function (
        type: string,
        ...rest: unknown[]
      ) {
        if (String(type).toLowerCase().includes('webgl')) return null
        return original.call(this, type, ...rest)
      }
    })
    await page.goto('/')

    // Static fallback: accessible image role, no WebGL canvas, note shown.
    const fallback = page.getByRole('img')
    await expect(fallback).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByText(/3D view unavailable/i)).toBeVisible()

    // …but the whole navigation contract still works.
    await page.locator('[data-building="home"]').click()
    await expect(page).toHaveURL(/section=home/)
    const panel = page.getByTestId('section-panel')
    await expect(panel.getByRole('heading', { level: 1, name: 'About' })).toBeVisible({
      timeout: 3000,
    })

    await panel.getByRole('button', { name: 'Close section' }).click()
    await expect(panel).toHaveCount(0)
    await expect(page).not.toHaveURL(/section=/)
    await expect(fallback).toHaveAttribute('data-state', 'overview')
  })
})
