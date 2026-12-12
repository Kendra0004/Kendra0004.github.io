import { expect, test, type Page } from '@playwright/test'

/**
 * Phase 3.7 manual-drag contracts (replacing the old hover orbit):
 *  - horizontal drag rotates around the village (yaw follows dx),
 *  - vertical drag adjusts elevation within the ±10° limit,
 *  - the look-at target and zoom never change during a drag,
 *  - release keeps the angle (see phase4 for the idle-resume check).
 *
 * Observables: `canvas.dataset.orbit` ("yaw,pitch" degrees) and
 * `canvas.dataset.camera` ("targetX,targetY,zoom").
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

async function drag(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + dx, from.y + dy, {})
  await page.mouse.up()
}

test.describe('mouse drag orbit', () => {
  test('horizontal drag rotates left and right around the village', async ({ page }) => {
    await page.goto('/')
    await welcomeGone(page)
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview')
    const pt = await emptyCanvasPoint(page)

    await drag(page, pt, 100, 0)
    const right = await orbit(page)
    expect(right.yaw).toBeGreaterThan(5)

    // Dragging back left reverses the yaw (unbounded around the village).
    await drag(page, pt, -220, 0)
    const left = await orbit(page)
    expect(left.yaw).toBeLessThan(right.yaw - 10)
  })

  test('vertical drag clamps elevation to ±10°', async ({ page }) => {
    await page.goto('/')
    await welcomeGone(page)
    const pt = await emptyCanvasPoint(page)

    await drag(page, pt, 0, 400)
    const down = await orbit(page)
    expect(down.pitch).toBeGreaterThan(0)
    expect(down.pitch).toBeLessThanOrEqual(10)

    await drag(page, pt, 0, -900)
    const up = await orbit(page)
    expect(up.pitch).toBeLessThan(0)
    expect(up.pitch).toBeGreaterThanOrEqual(-10)
  })

  test('the look-at target and zoom never change during a drag', async ({ page }) => {
    await page.goto('/')
    await welcomeGone(page)
    const centre = await camera(page)
    expect(centre).toMatch(/^[-\d.]+,[-\d.]+,[\d.]+$/)

    const pt = await emptyCanvasPoint(page)
    await page.mouse.move(pt.x, pt.y)
    await page.mouse.down()
    expect(await camera(page)).toBe(centre)
    await page.mouse.move(pt.x - 160, pt.y + 60, {})
    expect(await camera(page)).toBe(centre)
    await page.mouse.up()
    expect(await camera(page)).toBe(centre)
    expect((await orbit(page)).yaw).toBeLessThan(-5)
  })
})
