// Only same-site paths ("/leads/abc"), never "//evil.com" or "https://…",
// so a crafted ?redirect= link can't send someone to another website.
export function safeRedirectPath(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  if (!value.startsWith('/') || value.startsWith('//')) return undefined
  if (value.includes('\\')) return undefined
  return value
}
