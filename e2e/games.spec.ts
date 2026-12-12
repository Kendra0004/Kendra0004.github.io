import { expect, test, type Page } from '@playwright/test'

/**
 * Village mini-game contract (lantern festival only):
 *  - the festival toggle flips aria-pressed; while on, the scene
 *    goes night (canvas data-night="on") and the birds hide
 *    (data-animals drops), and a tap on the canvas — anywhere,
 *    ground or sky — spawns a lantern (data-lanterns on the
 *    canvas); a drag still only rotates the camera,
 *  - turning it off returns day (data-night="off"), clears the
 *    sky immediately, and further taps spawn nothing,
 *  - reduced motion hides the festival toggle.
 *
 * Input note: this suite runs on software WebGL (~5 fps in CI),
 * where Playwright's actionability checks take ~2.5 s. Game
 * buttons are driven with RAW pointer input (page.mouse), with a
 * hit-test guard keeping the taps honest.
 */

async function welcomeGone(page: Page): Promise<void> {
  await expect(page.locator('canvas')).toBeAttached({ timeout: 15_000 })
  await expect(page.getByTestId('welcome-screen')).toHaveCount(0, { timeout: 15_000 })
  await expect(page.getByText('Loading village…')).toHaveCount(0)
}

/** Raw tap on a testid'd button: hit-test the center first (nothing
 *  may cover it), then dispatch real pointer input. */
async function tapTestId(page: Page, testId: string): Promise<void> {
  const box = await page.getByTestId(testId).boundingBox()
  expect(box, `${testId} has no box`).not.toBeNull()
  const x = box!.x + box!.width / 2
  const y = box!.y + box!.height / 2
  const hit = await page.evaluate((id) => {
    const target = document.querySelector(`[data-testid="${id}"]`)
    const rect = target?.getBoundingClientRect()
    if (!target || !rect) return false
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    return top !== null && (top === target || target.contains(top))
  }, testId)
  expect(hit, `${testId} is covered at its center`).toBe(true)
  await page.mouse.click(x, y)
}

/** A raw tap at any fractional canvas position whose topmost
 *  element is the canvas itself (hotspot buttons may cover some
 *  candidate points on small screens). */
async function tapAnyCanvasPoint(page: Page): Promise<void> {
  const box = await page.locator('canvas').boundingBox()
  expect(box, 'canvas has no box').not.toBeNull()
  for (const fy of [0.5, 0.58, 0.66, 0.74, 0.42]) {
    for (const fx of [0.5, 0.4, 0.6, 0.45, 0.55]) {
      const x = box!.x + box!.width * fx
      const y = box!.y + box!.height * fy
      const ok = await page.evaluate(([x, y]) => {
        const c = document.querySelector('canvas')
        return c !== null && document.elementFromPoint(x, y) === c
      }, [x, y])
      if (ok) {
        await page.mouse.click(x, y)
        return
      }
    }
  }
  throw new Error('no canvas point found')
}

/** Find a raw-drag lane on plain canvas: start AND end points hit
 *  the canvas itself and stay clear of every hotspot button (camera
 *  rotation can shift them), so the gesture can never open a
 *  section panel mid-test. The search costs roundtrips, so it
 *  happens BEFORE the clock-sensitive parts of a test. */
async function findDragLane(page: Page): Promise<{ x: number; y: number }> {
  const box = await page.locator('canvas').boundingBox()
  expect(box, 'canvas has no box').not.toBeNull()
  const lane = await page.evaluate(
    ([bx, by, bw, bh]) => {
      const c = document.querySelector('canvas')
      if (!c) return null
      const hotspots = Array.from(document.querySelectorAll('[data-building]')).map((e) => {
        const r = e.getBoundingClientRect()
        return { x: r.left, y: r.top, w: r.width, h: r.height }
      })
      // Keep 70 px away from every building hotspot.
      const clear = (x: number, y: number) =>
        hotspots.every((h) => x < h.x - 70 || x > h.x + h.w + 70 || y < h.y - 70 || y > h.y + h.h + 70)
      for (const fy of [0.5, 0.58, 0.66, 0.74, 0.42]) {
        for (const fx of [0.4, 0.5, 0.6, 0.45, 0.55]) {
          const x = bx + bw * fx
          const y = by + bh * fy
          if (!clear(x, y) || !clear(x + 60, y + 20)) continue
          if (document.elementFromPoint(x, y) === c && document.elementFromPoint(x + 60, y + 20) === c) {
            return { x, y }
          }
        }
      }
      return null
    },
    [box!.x, box!.y, box!.width, box!.height],
  )
  expect(lane, 'no plain canvas drag lane found').not.toBeNull()
  return lane!
}

/** Dispatch the drag on a lane found earlier — nothing slow may run
 *  between the test's last spawn and this call. */
async function performDrag(page: Page, lane: { x: number; y: number }): Promise<void> {
  await page.mouse.move(lane.x, lane.y)
  await page.mouse.down()
  await page.mouse.move(lane.x + 60, lane.y + 20, { steps: 5 })
  await page.mouse.up()
}

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  return errors
}

test.describe('village mini games', () => {
  test(
    'lantern festival: toggle, tap anywhere spawns, drag spawns nothing, off clears, night mode',
    async ({ page }) => {
      test.setTimeout(60_000)
      const errors = trackErrors(page)
      await page.goto('/')
      await welcomeGone(page)

      const toggle = page.getByTestId('festival-toggle')
      const canvas = page.locator('canvas')
      await expect(toggle).toBeVisible()
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')
      await expect(canvas).toHaveAttribute('data-night', 'off')
      await expect(canvas).toHaveAttribute('data-lanterns', '0')
      await expect(canvas).toHaveAttribute('data-boat', '1')
      const dayAnimals = await canvas.getAttribute('data-animals')

      // Resolve the drag lane while no clock is running.
      const lane = await findDragLane(page)

      // Arming the festival turns the scene night (birds hide).
      await tapTestId(page, 'festival-toggle')
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      await expect(canvas).toHaveAttribute('data-night', 'on')
      const nightAnimals = await canvas.getAttribute('data-animals')
      expect(nightAnimals).not.toBe(dayAnimals)
      // Boat and villagers are hidden during night too.
      await expect(canvas).toHaveAttribute('data-boat', '0')
      await expect(canvas).toHaveAttribute('data-walkers', '0')

      // A tap on the canvas anywhere spawns a lantern.
      await tapAnyCanvasPoint(page)
      await expect(canvas).toHaveAttribute('data-lanterns', '1', { timeout: 5000 })

      // A drag must NOT spawn: count stays exactly 1.
      await performDrag(page, lane)
      await page.waitForTimeout(150)
      expect(await canvas.getAttribute('data-lanterns')).toBe('1')

      // Festival still on; no section opened by the drag.
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      expect(await page.locator('[role="dialog"]').count()).toBe(0)

      // Turning it off returns day and clears the sky at once.
      await tapTestId(page, 'festival-toggle')
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')
      await expect(canvas).toHaveAttribute('data-night', 'off')
      await expect(canvas).toHaveAttribute('data-lanterns', '0')
      await expect(canvas).toHaveAttribute('data-boat', '1')

      // Without the festival, taps spawn nothing.
      await tapAnyCanvasPoint(page)
      await page.waitForTimeout(500)
      expect(await canvas.getAttribute('data-lanterns')).toBe('0')

      // No fishing UI remains.
      expect(await page.getByTestId('fishing-cast').count()).toBe(0)
      expect(await page.getByTestId('fishing-status').count()).toBe(0)
      expect(await page.getByTestId('catch-card').count()).toBe(0)
      expect(errors).toEqual([])
    },
  )

  test('reduced motion hides the festival', async ({ page }) => {
    test.setTimeout(60_000)
    const errors = trackErrors(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await welcomeGone(page)

    await expect(page.getByTestId('festival-toggle')).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
