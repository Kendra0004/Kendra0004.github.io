import { expect, test, type Page } from '@playwright/test'

/**
 * Phase 4 contracts (village refinement):
 *  - the "Welcome to Hoshimura" overlay shows once, fades when the
 *    village is ready, and NEVER re-shows when a panel opens/closes,
 *  - the idle auto-orbit drifts yaw only (data-orbit), never the
 *    target/zoom (data-camera),
 *  - a click on the empty canvas pauses the idle orbit without
 *    rotating; a drag rotates (pitch bounded ±10°), the release KEEPS
 *    the angle, and the idle orbit resumes after the 8–12 s delay,
 *  - hotspot/UI clicks never add rotation, and the idle orbit is off
 *    while a flight/panel is active,
 *  - the scene carries its walkers/boat/animals (5/1/5 desktop,
 *    3/1/5 on small screens),
 *  - reduced motion keeps data-orbit frozen forever (drag and idle
 *    both disabled), including a synthetic touch drag.
 *
 * Observables: `canvas.dataset.orbit` ("idleYaw+dragYaw,dragPitch" in
 * degrees), `canvas.dataset.camera`, the `data-walkers` / `data-boat` /
 * `data-animals` datasets, and the `[data-testid="welcome-screen"]`
 * overlay.
 */

async function orbit(page: Page): Promise<{ yaw: number; pitch: number }> {
  const raw = (await page.locator('canvas').getAttribute('data-orbit')) ?? '0,0'
  const [yaw, pitch] = raw.split(',').map(Number)
  return { yaw, pitch }
}

async function orbitYaw(page: Page): Promise<number> {
  return (await orbit(page)).yaw
}

/**
 * Wait for the village to be up, then for the welcome overlay to be
 * fully gone (it blocks clicks). The canvas wait matters: VillagePage
 * is a lazy chunk, and before it mounts the overlay simply doesn't
 * exist yet — a bare count(0) would pass vacuously.
 */
async function welcomeGone(page: Page) {
  await expect(page.locator('canvas')).toBeAttached({ timeout: 15_000 })
  await expect(page.getByTestId('welcome-screen')).toHaveCount(0, { timeout: 15_000 })
  // The lazy-route "Loading village…" Suspense fallback must also be
  // gone before an "empty canvas point" hit-test is meaningful.
  await expect(page.getByText('Loading village…')).toHaveCount(0)
}

/**
 * Find a point on the empty canvas (no hotspot button, no HUD) so a
 * press there really targets the canvas element itself.
 */
async function emptyCanvasPoint(page: Page): Promise<{ x: number; y: number }> {
  await expect(page.locator('canvas')).toBeAttached({ timeout: 15_000 })
  const pt = await page.evaluate(() => {
    const c = document.querySelector('canvas')
    if (!c) return null
    const r = c.getBoundingClientRect()
    const candidates = [
      [0.5, 0.18],
      [0.5, 0.3],
      [0.15, 0.45],
      [0.85, 0.55],
      [0.5, 0.88],
    ]
    for (const [fx, fy] of candidates) {
      const x = r.left + r.width * fx
      const y = r.top + r.height * fy
      if (document.elementFromPoint(x, y) === c) return { x, y }
    }
    return null
  })
  expect(pt, 'no empty canvas point found (HUD/hotspots cover the view)').not.toBeNull()
  return pt!
}

/** Raw press-drag-release on the empty canvas (no actionability wait). */
async function dragOnCanvas(
  page: Page,
  from: { x: number; y: number },
  dx: number,
  dy: number,
) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + dx, from.y + dy, {})
  await page.mouse.up()
}

test.describe('Phase 4 — welcome overlay', () => {
  test('shows once, fades when ready, and never re-shows on panel open/close', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/')
    // The greeting is up (or already fading) right after navigation —
    // never a blank frame without it.
    await expect(page.getByTestId('welcome-screen')).toBeAttached()
    await welcomeGone(page)

    // Open a section…
    const pt0 = await emptyCanvasPoint(page)
    await page.mouse.move(pt0.x, pt0.y)
    await page.mouse.down()
    await page.mouse.up()
    await page.waitForTimeout(200)
    await page.locator('[data-building="library"]').click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'contentOpen', {
      timeout: 5000,
    })
    // …and it must NOT come back while the panel is open…
    await expect(page.getByTestId('welcome-screen')).toHaveCount(0)

    // …nor after closing it.
    await page.getByRole('button', { name: 'Close section' }).click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview', {
      timeout: 5000,
    })
    await page.waitForTimeout(700)
    await expect(page.getByTestId('welcome-screen')).toHaveCount(0)
  })
})

test.describe('Phase 4 — idle auto-orbit', () => {
  test('drifts yaw only, leaving camera target/zoom untouched', async ({ page }) => {
    test.setTimeout(45_000)
    await page.goto('/')
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-camera', /.+/, { timeout: 10_000 })
    const cam0 = await canvas.getAttribute('data-camera')

    // No pointer input at all: after the mount grace the idle orbit
    // must start turning the view on its own (120 s per revolution →
    // >1° within a few seconds of engaging).
    await expect.poll(() => orbitYaw(page), { timeout: 20_000 }).toBeGreaterThan(1)

    // Yaw only: the look-at target + zoom are fixed (no elevation or
    // zoom change). Passive hover is gone, so pitch stays 0.
    const held = await orbit(page)
    expect(held.pitch).toBe(0)
    expect(await canvas.getAttribute('data-camera')).toBe(cam0)
  })

  test('reduced motion never starts it (drag disabled too)', async ({ page }) => {
    test.setTimeout(45_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview')
    // The overlay would swallow the synthetic press target — wait it out.
    await welcomeGone(page)

    // A full drag attempt must contribute nothing…
    const pt = await emptyCanvasPoint(page)
    await dragOnCanvas(page, pt, 140, 40)
    expect(await orbit(page)).toEqual({ yaw: 0, pitch: 0 })

    // …and past the mount grace (10 s) the idle orbit must STILL be
    // frozen — proving disabled, not merely delayed.
    await page.waitForTimeout(11_500)
    expect(await orbit(page)).toEqual({ yaw: 0, pitch: 0 })
  })
})

test.describe('Phase 4 — click pauses the orbit', () => {
  test('click on empty canvas stops it, then it resumes after the idle delay', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/')
    await welcomeGone(page)
    const pt = await emptyCanvasPoint(page)

    // Pause with a plain click (no travel → no rotation).
    await page.mouse.move(pt.x, pt.y)
    await page.mouse.down()
    await page.mouse.up()
    const pausedAt = await orbitYaw(page)

    // The orbit stays put through the 8–12 s inactivity window…
    await page.waitForTimeout(3000)
    expect(Math.abs((await orbitYaw(page)) - pausedAt)).toBeLessThan(0.02)

    // …then resumes on its own (no second click needed).
    await expect
      .poll(() => orbitYaw(page), { timeout: 20_000 })
      .toBeGreaterThan(pausedAt + 0.5)
  })
})

test.describe('Phase 4 — manual drag', () => {
  test('rotates with bounded pitch, release keeps the angle, idle resumes', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/')
    await welcomeGone(page)
    const pt = await emptyCanvasPoint(page)

    await dragOnCanvas(page, pt, 120, 40)
    const after = await orbit(page)
    // 120 px × 0.14°/px ≈ 16.8° of yaw; pitch 40 px × 0.07 ≈ 2.8°,
    // never past the ±10° bound.
    expect(after.yaw).toBeGreaterThan(5)
    expect(Math.abs(after.pitch)).toBeLessThanOrEqual(10)

    // Release KEEPS the angle (nothing eases back)…
    await page.waitForTimeout(2000)
    expect(await orbit(page)).toEqual(after)

    // …and idle resumes only after the 8–12 s delay from the release.
    await expect
      .poll(() => orbitYaw(page), { timeout: 20_000 })
      .toBeGreaterThan(after.yaw + 0.5)
  })

  test('touch drag rotates too (no fine-pointer requirement)', async ({ page }) => {
    test.setTimeout(45_000)
    await page.goto('/')
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-orbit', /.+/, { timeout: 10_000 })

    // Synthetic touch pointer events straight at the canvas (the real
    // listeners on window handle them; pointer capture is best-effort).
    await page.evaluate(() => {
      const c = document.querySelector('canvas')
      if (!c) throw new Error('no canvas')
      const opts = (x: number, y: number) =>
        ({
          clientX: x,
          clientY: y,
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          bubbles: true,
        }) satisfies PointerEventInit
      c.dispatchEvent(new PointerEvent('pointerdown', opts(120, 400)))
      window.dispatchEvent(new PointerEvent('pointermove', opts(220, 430)))
      window.dispatchEvent(new PointerEvent('pointerup', opts(220, 430)))
    })

    await expect.poll(() => orbitYaw(page), { timeout: 5000 }).toBeGreaterThan(5)
    // Release keeps it (idle delay runs from the release).
    const held = await orbit(page)
    await page.waitForTimeout(1500)
    expect(await orbit(page)).toEqual(held)
  })
})

test.describe('Phase 4 — clicks outside the canvas never rotate', () => {
  test('hotspot and panel clicks leave the orbit untouched; idle off during flight/panel', async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await page.goto('/')
    await welcomeGone(page)

    // Make the orbit angle non-zero first, so "unchanged" is a real
    // assertion and not a coincidence at 0°.
    const pt = await emptyCanvasPoint(page)
    await dragOnCanvas(page, pt, 90, 0)
    const held = await orbit(page)
    expect(held.yaw).toBeGreaterThan(3)

    // Hotspot click (outside the canvas) → flight → panel: the angle
    // must not move at any point (idle is off while not in overview).
    await page.mouse.move(page.viewportSize()!.width / 2, 40)
    await page.locator('[data-building="library"]').click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'transitioning', {
      timeout: 3000,
    })
    expect(await orbit(page)).toEqual(held)
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'contentOpen', {
      timeout: 5000,
    })
    expect(await orbit(page)).toEqual(held)
    await page.waitForTimeout(2000)
    expect(await orbit(page)).toEqual(held)

    // Closing: still held immediately after the return…
    await page.getByRole('button', { name: 'Close section' }).click()
    await expect(page.locator('canvas')).toHaveAttribute('data-state', 'overview', {
      timeout: 5000,
    })
    expect(await orbit(page)).toEqual(held)
    // …and still held through the returning flight + resume delay.
    await page.waitForTimeout(1500)
    expect(await orbit(page)).toEqual(held)
  })
})

test.describe('Phase 4 — village life', () => {
  test('the scene carries walkers, the boat and animals', async ({ page }) => {
    test.setTimeout(45_000)
    await page.goto('/')
    const canvas = page.locator('canvas')
    const isSmall = test.info().project.name === 'mobile-chromium'
    await expect(canvas).toHaveAttribute('data-walkers', isSmall ? '3' : '5', {
      timeout: 10_000,
    })
    await expect(canvas).toHaveAttribute('data-boat', '1')
    // Default season is spring: 2 rabbits + 1 cat + 6 birds = 9.
    await expect(canvas).toHaveAttribute('data-animals', '9')
  })
})
