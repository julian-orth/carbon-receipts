import { expect, test } from '@playwright/test'
import { signInAsDemo } from './helpers.ts'

// Strings: the e2e project has no DOM typings, and the code runs in the browser anyway.
const scrollY = () => `window.scrollY`

test('a new page always starts at the top', async ({ page }) => {
  await signInAsDemo(page)
  await page.getByRole('link', { name: 'Datenbasis' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Datenbasis' })).toBeVisible()
  // The page is only long once the factor list is there.
  await expect(
    page.getByRole('region', { name: 'Alle Faktoren' }).getByRole('heading', { level: 3 }).first(),
  ).toBeVisible()

  await page.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight)`)
  await expect.poll(() => page.evaluate(scrollY())).toBeGreaterThan(500)
  await page.getByRole('link', { name: 'Über das Projekt' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Über dieses Projekt' })).toBeVisible()
  await expect.poll(() => page.evaluate(scrollY())).toBe(0)
})
