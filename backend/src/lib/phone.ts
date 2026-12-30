// Canadian geographic area codes (NANP). Used to accept only Canadian cell
// numbers for the handyman's alerts.
const CANADIAN_AREA_CODES = new Set([
  '204',
  '226',
  '236',
  '249',
  '250',
  '257',
  '263',
  '289',
  '306',
  '343',
  '354',
  '365',
  '367',
  '368',
  '382',
  '403',
  '416',
  '418',
  '428',
  '431',
  '437',
  '438',
  '450',
  '468',
  '474',
  '506',
  '514',
  '519',
  '548',
  '579',
  '581',
  '584',
  '587',
  '604',
  '613',
  '639',
  '647',
  '672',
  '683',
  '705',
  '709',
  '742',
  '753',
  '778',
  '780',
  '782',
  '807',
  '819',
  '825',
  '867',
  '873',
  '879',
  '902',
  '905',
  '942',
])

const NANP_E164 = /^\+1\d{10}$/

// "514 555-1234", "(514) 555-1234", "+1 514-555-1234" → "+15145551234".
// Returns null if it isn't a Canadian number.
export function toCanadianE164(input: string): string | null {
  const digits = input.replace(/\D/g, '')
  const national =
    digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (national.length !== 10) return null
  if (!CANADIAN_AREA_CODES.has(national.slice(0, 3))) return null
  return `+1${national}`
}

// Can we text this caller? Twilio sends placeholders like "anonymous" or
// "+266696687" for blocked caller IDs; we only text North American numbers.
export function isTextableNumber(from: string): boolean {
  return NANP_E164.test(from)
}

// "+15145551234" → "(514) 555-1234". Other formats are returned unchanged.
export function formatPhone(e164: string): string {
  if (!NANP_E164.test(e164)) return e164
  return `(${e164.slice(2, 5)}) ${e164.slice(5, 8)}-${e164.slice(8)}`
}
