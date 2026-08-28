import { test, expect } from '@playwright/test'

test.describe('browsing and checkout', () => {
  test('scenario 1: the full catalog is browsable without logging in', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Clothing' }).first().click()
    await expect(page.getByRole('heading', { name: 'Clothing' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Merino Rib Cardigan/i })).toBeVisible()
  })

  test('scenario 2: checkout redirects to login when signed out', async ({ page }) => {
    await page.goto('/checkout')
    // The app builds this URL with a literal (unencoded) slash — `/` is not a
    // reserved character in a query-string value, so it's never percent-encoded.
    await expect(page).toHaveURL(/\/login\?redirect=\/checkout/)
  })

  test('scenarios 3 and 4: sign up, add to cart, check out, see confirmation', async ({ page }) => {
    const email = `wren-oak-test-${Date.now()}@example.com`

    await page.goto('/clothing')
    await page.getByRole('link', { name: /Merino Rib Cardigan/i }).click()
    await page.getByRole('button', { name: 'Add to cart' }).click()
    await expect(page.getByRole('button', { name: /Added/i })).toBeVisible()

    await page.goto('/signup?redirect=/checkout')
    await page.getByLabel('Name').fill('Playwright Tester')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('correct-horse-battery')
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page).toHaveURL('/checkout')
    await page.getByLabel('Full name').fill('Playwright Tester')
    await page.getByLabel('Shipping address').fill('1 Test Way, Toronto, ON')
    await page.getByRole('button', { name: 'Place order' }).click()

    await expect(page).toHaveURL(/\/order-confirmation\//)
    await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible()
  })
})
