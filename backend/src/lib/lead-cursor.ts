// Keyset cursor for the lead list: the last row's created_at (full
// microsecond precision, as Postgres stores it) and id, base64url-encoded so
// the client treats it as opaque.

export type LeadCursor = { createdAt: string; id: string }

// to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function encodeLeadCursor(cursor: LeadCursor): string {
  return Buffer.from(`${cursor.createdAt}|${cursor.id}`).toString('base64url')
}

// null when the cursor was not made by encodeLeadCursor.
export function decodeLeadCursor(value: string): LeadCursor | null {
  const [createdAt, id, ...rest] = Buffer.from(value, 'base64url')
    .toString('utf8')
    .split('|')
  if (rest.length > 0 || !createdAt || !id) return null
  if (!TIMESTAMP.test(createdAt) || !UUID.test(id)) return null
  if (Number.isNaN(Date.parse(createdAt))) return null
  return { createdAt, id }
}
