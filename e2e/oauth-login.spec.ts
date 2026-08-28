import { test, expect } from '@playwright/test'

function mockOAuthRedirect(page: import('@playwright/test').Page) {
  // The intercepted request's URL is on the placeholder Supabase host
  // (http://127.0.0.1:54321/...), so the Location header must be an
  // ABSOLUTE url back to the app — a relative "/" would resolve against
  // that placeholder host instead and fail to connect.
  return page.route('**/auth/v1/authorize**', async (route) => {
    await route.fulfill({
      status: 302,
      headers: { location: 'http://localhost:3000/' },
    })
  })
}

test('scenario 5: Facebook login button starts the OAuth handoff', async ({ page }) => {
  await mockOAuthRedirect(page)
  await page.goto('/login')
  await page.getByRole('button', { name: 'Continue with Facebook' }).click()
  await expect(page).toHaveURL('/')
})

test('scenario 6: Google login button starts the OAuth handoff', async ({ page }) => {
  await mockOAuthRedirect(page)
  await page.goto('/login')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page).toHaveURL('/')
})
