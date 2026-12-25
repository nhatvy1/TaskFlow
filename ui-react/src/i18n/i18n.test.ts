import { afterEach, describe, expect, it } from 'vitest'
import { getTemplates } from '@/features/templates/catalog'
import i18n from '@/i18n'

describe('i18n', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('localizes plural counts in English and Vietnamese', async () => {
    await i18n.changeLanguage('en')
    expect(i18n.t('counts.members', { count: 1 })).toBe('1 member')
    expect(i18n.t('counts.members', { count: 3 })).toBe('3 members')

    await i18n.changeLanguage('vi')
    expect(i18n.t('counts.members', { count: 1 })).toBe('1 thành viên')
    expect(i18n.t('counts.members', { count: 3 })).toBe('3 thành viên')
  })

  it('localizes interpolated messages', async () => {
    await i18n.changeLanguage('vi')
    expect(i18n.t('labels.updated', { time: '2 phút trước' })).toBe(
      'Cập nhật 2 phút trước',
    )
  })

  it('localizes template catalog content per language', async () => {
    await i18n.changeLanguage('en')
    const enTemplate = getTemplates(i18n.getFixedT('en', 'templates')).find(
      (template) => template.slug === 'kanban-basics',
    )
    expect(enTemplate?.name).toBe('Kanban basics')
    expect(enTemplate?.columns[0]?.title).toBe('Backlog')

    await i18n.changeLanguage('vi')
    const viTemplate = getTemplates(i18n.getFixedT('vi', 'templates')).find(
      (template) => template.slug === 'kanban-basics',
    )
    expect(viTemplate?.name).toBe('Kanban cơ bản')
    expect(viTemplate?.columns[0]?.title).toBe('Danh sách chờ')
  })
})
