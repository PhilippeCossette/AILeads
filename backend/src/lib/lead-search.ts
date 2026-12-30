// Turns the dashboard search box into SQL patterns: part of the name (any
// case), and part of the phone number when the text has 3+ digits, so
// "514 555", "(514) 555-1234" and "5551234" all match +15145551234.

const MIN_PHONE_DIGITS = 3

export type LeadSearch = {
  namePattern: string
  phonePattern: string | null
}

// Escapes LIKE wildcards so "%" or "_" typed by the user match themselves.
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&')
}

export function parseLeadSearch(q: string): LeadSearch {
  const digits = q.replace(/\D/g, '')
  return {
    namePattern: `%${escapeLike(q.trim())}%`,
    phonePattern: digits.length >= MIN_PHONE_DIGITS ? `%${digits}%` : null,
  }
}
