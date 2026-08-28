export function getRedirectTarget(
  value: string | string[] | undefined,
  fallback = '/'
): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw) return fallback
  if (!raw.startsWith('/') || raw.startsWith('//')) return fallback
  return raw
}
