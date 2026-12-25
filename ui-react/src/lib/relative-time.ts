import i18n from '@/i18n'

export function relativeTime(value: string, now = Date.now()) {
  const diff = now - new Date(value).getTime()
  const minutes = Math.round(diff / 60_000)

  if (minutes < 1) {
    return i18n.t('time.justNow')
  }

  if (minutes < 60) {
    return i18n.t('time.minutesAgo', { count: minutes })
  }

  const hours = Math.round(minutes / 60)

  if (hours < 24) {
    return i18n.t('time.hoursAgo', { count: hours })
  }

  const days = Math.round(hours / 24)

  if (days === 1) {
    return i18n.t('time.yesterday')
  }

  if (days < 7) {
    return i18n.t('time.daysAgo', { count: days })
  }

  return new Intl.DateTimeFormat(i18n.language, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}
