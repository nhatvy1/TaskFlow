import { expect, test } from '@playwright/test'

test('follows the system dark preference when nothing is stored', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.addInitScript(() => {
    localStorage.removeItem('pipeline-theme')
  })

  await page.goto('/')

  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('a stored preference overrides the system preference', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.addInitScript(() => {
    localStorage.setItem('pipeline-theme', 'light')
  })

  await page.goto('/')

  await expect(page.locator('html')).not.toHaveClass(/dark/)
})
