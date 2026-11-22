import { expect, test } from '@playwright/test'
import { signInAsDemo } from './helpers.ts'

test('admin: the figures are for admins only', async ({ page }) => {
  await signInAsDemo(page)

  // No menu entry for someone who is not an admin ...
  await page.getByRole('button', { name: /Konto-Menü/ }).click()
  await expect(page.getByRole('menuitem', { name: 'Konto' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Admin' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  // ... and the address gives the same answer as any unknown page.
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Seite nicht gefunden' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Admin' })).toHaveCount(0)
})
