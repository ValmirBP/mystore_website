import { test, expect } from '@playwright/test'

function mockOAuthRedirect(page: import('@playwright/test').Page) {
  return Promise.all([
    page.route('**/auth/v1/authorize**', async (route) => {
      const url = new URL(route.request().url())
      const redirectTo = url.searchParams.get('redirect_to') ?? '/'
      await route.fulfill({
        status: 302,
        headers: { location: `${redirectTo}?code=mock-oauth-code` },
      })
    }),
    page.route('**/auth/callback**', async (route) => {
      await route.fulfill({ status: 302, headers: { location: '/' } })
    }),
  ])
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
