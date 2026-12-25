import { expect, test } from '@playwright/test'

test('defaults to Vietnamese and switches to English', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem('pipeline-language')
  })

  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      name: 'Đưa công việc tiến về phía trước, cùng nhau.',
    }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()

  await expect(
    page.getByRole('heading', { name: 'Move work forward, together.' }),
  ).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  const stored = await page.evaluate(() =>
    localStorage.getItem('pipeline-language'),
  )
  expect(stored).toBe('en')

  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Move work forward, together.' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Tiếng Việt' }).click()
  await expect(
    page.getByRole('heading', {
      name: 'Đưa công việc tiến về phía trước, cùng nhau.',
    }),
  ).toBeVisible()
})
