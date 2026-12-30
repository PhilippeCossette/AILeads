// Display helpers for North American numbers stored as E.164 (+15145551234).

const NANP_E164 = /^\+1\d{10}$/

// "+15145551234" → "(514) 555-1234". Anything else is shown as-is.
export function formatPhoneNumber(e164: string): string {
  if (!NANP_E164.test(e164)) return e164
  return `(${e164.slice(2, 5)}) ${e164.slice(5, 8)}-${e164.slice(8)}`
}

// Carrier codes the handyman dials on his own cell to forward missed calls
// to his Twilio number (standard GSM codes, used by Canadian carriers).
export function forwardingCodes(e164: string) {
  const digits = e164.replace(/\D/g, '')
  return {
    all: `**004*${digits}#`, // no answer + busy + unreachable at once
    noAnswer: `**61*${digits}#`,
    busy: `**67*${digits}#`,
    unreachable: `**62*${digits}#`,
    turnOff: '##004#',
  }
}

// tel: link for tap-to-call.
export function telHref(e164: string): string {
  return `tel:${e164}`
}
