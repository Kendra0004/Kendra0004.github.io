import { expect, test, type Page } from '@playwright/test'

/**
 * Phase 3.6 contracts:
 *  - winter snow shells cover ALL EIGHT buildings (12 Blender GLB roof
 *    meshes + 3 named roof meshes per cottage = 18) and disappear when
 *    the season leaves winter,
 *  - the Village Hall's Career Timeline panel carries the blue
 *    "Download Resume" button pointing at `/files/resume.pdf`,
 *  - the same button is on the direct `/resume` route.
 *
 * Bridge orientation, river shape and cloud removal have no DOM
 * observable — they are covered by unit tests
 * (world/bridge.test.ts, world/river.test.ts, scene/sky.test.ts) and
 * the visual verification screenshots.
 */

async function setSeason(page: Page, season: 'spring' | 'winter') {
  const button = page.getByRole('button', { name: /^(spring|summer|autumn|winter)$/i })
  await button.click()
  await page.getByRole('menuitemradio', { name: new RegExp(`^${season}$`, 'i') }).click()
}

test.describe('winter snow', () => {
  test('covers all eight buildings and disappears on leaving winter', async ({ page }) => {
    await page.goto('/')

    // Headless WebGL can fail to initialise on a busy machine; the
    // illustrated fallback has no 3D scene (and therefore no snow
    // shells) by design, so there is nothing to assert there.
    const hasCanvas = await page
      .locator('canvas')
      .first()
      .waitFor({ state: 'attached', timeout: 20_000 })
      .then(() => true, () => false)
    test.skip(!hasCanvas, 'WebGL canvas unavailable — illustrated fallback in use')

    await setSeason(page, 'winter')

    // Roof shells: 12 GLB roof meshes + 2 slopes + 1 ridge per cottage.
    await expect
      .poll(
        async () => page.evaluate(() => Number(document.body.dataset.winterSnow ?? 0)),
        { timeout: 20_000 },
      )
      .toBeGreaterThanOrEqual(18)

    const count = await page.evaluate(() => Number(document.body.dataset.winterSnow))
    expect(count).toBeLessThanOrEqual(30)

    // Leaving winter removes the shells (after the short fade).
    await setSeason(page, 'spring')
    await expect
      .poll(
        async () =>
          page.evaluate(() => ('winterSnow' in document.body.dataset ? 1 : 0)),
        { timeout: 20_000 },
      )
      .toBe(0)
  })
})

test.describe('resume download', () => {
  test('Village Hall career panel carries the Download Resume button', async ({ page }) => {
    await page.goto('/?section=station')
    const panel = page.getByTestId('section-panel')
    await expect(panel).toBeVisible()

    const link = panel.getByTestId('resume-download')
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/files/resume.pdf')
    // Download filename is derived from profile.fullName in content.
    await expect(link).toHaveAttribute('download', /_Resume\.pdf$/)
    await expect(link).toContainText('Resume')

    // It lives in the header, beside the season (weather) control.
    await expect(panel.locator('header').getByTestId('resume-download')).toHaveCount(1)
    await expect(panel.getByTestId('resume-download')).toHaveCount(1)

    // The panel's existing content is untouched.
    await expect(panel.getByRole('heading', { level: 1, name: 'Résumé' })).toBeVisible()
    await expect(panel.getByRole('heading', { name: /Career timeline/i })).toBeVisible()
  })

  test('the direct /resume route offers the same download', async ({ page }) => {
    await page.goto('/resume')
    const link = page.getByTestId('resume-download')
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/files/resume.pdf')
    await expect(link).toContainText('Resume')
    await expect(page.getByRole('heading', { name: /Career timeline/i })).toBeVisible()
  })
})
