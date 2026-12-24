export function relativeTime(value: string, now = Date.now()) {
  const diff = now - new Date(value).getTime()
  const minutes = Math.round(diff / 60_000)

  if (minutes < 1) {
    return 'just now'
  }

  if (minutes < 60) {
    return `${minutes}m ago`
  }

  const hours = Math.round(minutes / 60)

  if (hours < 24) {
    return `${hours}h ago`
  }

  const days = Math.round(hours / 24)

  if (days === 1) {
    return 'yesterday'
  }

  if (days < 7) {
    return `${days}d ago`
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}
