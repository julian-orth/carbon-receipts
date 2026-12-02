import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { settleAnimations, signInAsDemo } from './helpers.ts'

async function expectNoSeriousViolations(page: Page) {
  await settleAnimations(page)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  )
  expect(
    serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([])
}

test('login page', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
  await expectNoSeriousViolations(page)
})

test('dashboard, receipts and review', async ({ page }) => {
  await signInAsDemo(page)
  await expect(page.getByRole('region', { name: 'Verlauf' })).toBeVisible()
  await expectNoSeriousViolations(page)

  await page
    .getByRole('navigation', { name: 'Hauptnavigation' })
    .getByRole('link', { name: 'Belege' })
    .click()
  // Receipts are grouped by month; the newest month starts open.
  await expect(page.getByRole('heading', { name: 'Deine Belege' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Dieser Monat/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await expectNoSeriousViolations(page)

  await page
    .getByRole('listitem')
    .filter({ hasText: 'Wochenmarkt' })
    .getByRole('link', { name: 'Prüfen' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Wochenmarkt' })).toBeVisible()
  // The totals fade in once the items are loaded; checked mid-fade their contrast is too low.
  await expect(page.getByText('Summe', { exact: true })).toBeVisible()
  await expectNoSeriousViolations(page)
})
