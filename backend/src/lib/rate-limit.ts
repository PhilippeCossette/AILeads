// "At most `max` per `windowMs`" for each key, in memory: resets on restart
// and is per server instance — see docs/reminders/README.md.
export function createRateLimit({
  max,
  windowMs,
}: {
  max: number
  windowMs: number
}) {
  const hits = new Map<string, number[]>()
  // Returns false once the limit is reached.
  return (key: string, now = Date.now()): boolean => {
    for (const [other, times] of hits) {
      if (times.every((time) => now - time >= windowMs)) hits.delete(other)
    }
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs)
    if (recent.length >= max) return false
    hits.set(key, [...recent, now])
    return true
  }
}
