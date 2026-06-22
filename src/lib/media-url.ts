const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '')

export function toAbsoluteMediaUrl(path: string | null | undefined): string | null {
  if (path == null) return null
  const trimmed = String(path).trim()
  if (trimmed === '') return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed
  if (trimmed.startsWith('/')) return `${API_BASE}${trimmed}`
  if (trimmed.startsWith('preset:') || trimmed.startsWith('gradient:')) return trimmed
  return `${API_BASE}/${trimmed}`
}
