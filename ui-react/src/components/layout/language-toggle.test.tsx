import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n, { LANGUAGE_STORAGE_KEY } from '@/i18n'
import { LanguageToggle } from './language-toggle'

describe('LanguageToggle', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await i18n.changeLanguage('vi')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('defaults to Vietnamese and switches to English with persistence', async () => {
    const user = userEvent.setup()
    render(<LanguageToggle />)

    const viButton = screen.getByRole('button', { name: 'Tiếng Việt' })
    const enButton = screen.getByRole('button', { name: 'English' })

    expect(viButton).toHaveAttribute('aria-pressed', 'true')
    expect(enButton).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement.lang).toBe('vi')

    await user.click(enButton)

    expect(enButton).toHaveAttribute('aria-pressed', 'true')
    expect(viButton).toHaveAttribute('aria-pressed', 'false')
    expect(i18n.language).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')

    await user.click(viButton)

    expect(viButton).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('vi')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('vi')
  })
})
