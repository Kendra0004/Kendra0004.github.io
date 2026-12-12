import { expect, test, type Page } from '@playwright/test'

/**
 * Phase 3.3/3.7 contracts:
 *  - three.js village code-split behind a lazy import (portfolio routes
 *    never fetch the WebGL chunk),
 *  - PASSIVE pointer movement never moves the camera: only drag (and
 *    the idle orbit) may change the view,
 *  - rotation never breaks hotspot selection.
 *
 * Observables: `canvas.dataset.orbit` ("yaw,pitch" degrees) and
 * `canvas.dataset.camera` ("targetX,targetY,zoom"), written by the
 * VillageCamera frame loop. The old `data-parallax` hook is gone with
 * the pointer-parallax layer it described.
 */

async function orbit(page: Page): Promise<{ yaw: number; pitch: number }> {
  const raw = (await page.locator('canvas').getAttribute('data-orbit')) ?? '0,0'
  const [yaw, pitch] = raw.split(',').map(Number)
  return { yaw, pitch }
}

async function camera(page: Page): Promise<string> {
  return (await page.locator('canvas').getAttribute('data-camera')) ?? ''
}

async function welcomeGone(page: Page) {
  await expect(page.locator('canvas')).toBeAttached({ timeout: 15_000 })
  await expect(page.getByTestId('welcome-screen')).toHaveCount(0, { timeout: 15_000 })
  // The lazy-route "Loading village…" Suspense fallback must also be
  // gone before an "empty canvas point" hit-test is meaningful.
  await expect(page.getByText('Loading village…')).toHaveCount(0)
}

/** A point on the empty canvas (no hotspot, no HUD). */
async function emptyCanvasPoint(page: Page): Promise<{ x: number; y: number }> {
  const pt = await page.evaluate(() => {
    const c = document.querySelector('canvas')
    if (!c) return null
    const r = c.getBoundingClientRect()
    for (const fy of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      for (const fx of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      const x = r.left + r.width * fx
      const y = r.top + r.height * fy
      if (document.elementFromPoint(x, y) === c) return { x, y }
      }
    }
    return null
  })
  expect(pt, 'no empty canvas point found').not.toBeNull()
  return pt!
}

test.describe('lazy village bundle', () => {
  test('the village route fetches its own chunk and renders the canvas', async ({ page }) => {
    const chunk = page.waitForResponse((r) => /VillagePage-[\w-]+\.js$/.test(r.url()))
    await page.goto('/')
    await chunk
    await expect(page.locator('canvas')).toBeVisible()
  })

  test('portfolio routes never request the WebGL chunk', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (r) => {
      if (/\.js(\?|$)/.test(r.url())) requests.push(r.url())
    })
    await page.goto('/about')
    await expect(page.getByRole('heading', { level: 1, name: 'About' })).toBeVisible()
    expect(requests.filter((u) => /VillagePage-[\w-]+\.js$/.test(u))).toHaveLength(0)
  })
})

test.describe('passive pointer movement', () => {
  test('never moves the camera and writes no parallax state', async ({ page }) => {
    await page.goto('/')
    await welcomeGone(page)
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-state', 'overview')
    const vp = page.viewportSize()!

    // Pause the idle orbit with a click on empty canvas, so the
    // view is frozen and any cursor movement is directly observable.
    const pt = await emptyCanvasPoint(page)
    await page.mouse.move(pt.x, pt.y)
    await page.mouse.down()
    await page.mouse.up()
    await page.waitForTimeout(300)
    const camBefore = await camera(page)

    // Sweep the whole viewport with NO button pressed.
    await page.mouse.move(40, 40)
    await page.mouse.move(vp.width - 40, vp.height - 40, { steps: 12 })
    await page.mouse.move(vp.width / 2, vp.height / 2, { steps: 12 })
    await page.waitForTimeout(300)

    // Passive movement must not advance the orbit: only the idle
    // drift (small, yaw-only) may change it — never the old hover
    // swing of ±18°/±3°.
    const after = await orbit(page)
    expect(Math.abs(after.yaw)).toBeLessThan(5)
    expect(Math.abs(after.pitch)).toBeLessThan(0.05)
    expect(await camera(page)).toBe(camBefore)
    // The obsolete hover-orbit hook must not exist at all.
    expect(await canvas.getAttribute('data-parallax')).toBeNull()
  })

  test('moving the cursor with a panel open never rotates the view', async ({ page }) => {
    await page.goto('/?section=library')
    const panel = page.getByTestId('section-panel')
    await expect(panel).toBeVisible()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'contentOpen')
    const vp = page.viewportSize()!

    const before = await orbit(page)
    await page.mouse.move(vp.width - 40, 40, { steps: 8 })
    await page.mouse.move(40, vp.height - 40, { steps: 8 })
    await page.waitForTimeout(700)
    const after = await orbit(page)
    expect(Math.abs(after.yaw - before.yaw)).toBeLessThan(0.05)
    expect(Math.abs(after.pitch - before.pitch)).toBeLessThan(0.05)
  })

  test('selection leaves hotspots clickable at the current angle', async ({ page }) => {
    await page.goto('/')
    await welcomeGone(page)
    // Pause the idle orbit with a click on empty canvas, so the
    // projected hotspots hold still for the click.
    const pt0 = await emptyCanvasPoint(page)
    await page.mouse.move(pt0.x, pt0.y)
    await page.mouse.down()
    await page.mouse.up()
    await page.waitForTimeout(200)

    await page.locator('[data-building="library"]').click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'contentOpen', {
      timeout: 5000,
    })
    await page.getByRole('button', { name: 'Close section' }).click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview', {
      timeout: 5000,
    })

    await page.locator('[data-building="post-office"]').click()
    await expect(page).toHaveURL(/section=post-office/)
  })
})

test.describe('drag does not select buildings', () => {
  test('a press-drag on empty canvas rotates without opening a section', async ({ page }) => {
    await page.goto('/')
    await welcomeGone(page)
    const pt = await emptyCanvasPoint(page)
    const before = await orbit(page)

    await page.mouse.move(pt.x, pt.y)
    await page.mouse.down()
    await page.mouse.move(pt.x + 120, pt.y + 20, {})
    await page.mouse.up()

    expect((await orbit(page)).yaw).toBeGreaterThan(before.yaw + 5)
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview')
    await expect(page.getByTestId('section-panel')).toHaveCount(0)
  })
})

test.describe('reduced motion & touch', () => {
  test('reduced motion keeps the camera perfectly still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview')
    const vp = page.viewportSize()!

    await page.mouse.move(vp.width - 40, vp.height - 40, { steps: 6 })
    await page.waitForTimeout(700)
    expect(await orbit(page)).toEqual({ yaw: 0, pitch: 0 })
  })

  test('touch-only devices ignore passive pointer movement', async ({ page }) => {
    const coarse = await page.evaluate(
      () => !window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    )
    test.skip(!coarse, 'device does not report a coarse pointer')

    await page.goto('/')
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview')
    const vp = page.viewportSize()!

    await page.mouse.move(vp.width - 40, vp.height - 40)
    await page.waitForTimeout(700)
    expect(await orbit(page)).toEqual({ yaw: 0, pitch: 0 })
  })
})
