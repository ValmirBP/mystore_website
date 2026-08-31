export function getRedirectTarget(
  value: string | string[] | undefined,
  fallback = '/'
): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw) return fallback
  if (!raw.startsWith('/')) return fallback

  try {
    const url = new URL(raw, 'http://internal.invalid')
    if (url.origin !== 'http://internal.invalid') return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
