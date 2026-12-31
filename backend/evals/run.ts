// pnpm --filter backend eval:ai [name filter]
// Runs every case against the real model (ANTHROPIC_API_KEY from .env) and
// reports the pass rate. Costs a few cents; not part of CI.
import { smsFr } from '../src/lib/i18n/sms.fr.js'
import { mentionsDanger } from '../src/lib/safety.js'
import { analyzeTranscript } from '../src/services/call-analysis.service.js'
import { runGuardedIntakeTurn } from '../src/services/intake-ai.service.js'
import type { ConversationMessage } from '../src/services/intake-ai.service.js'
import { planTurn } from '../src/services/intake-turn.js'
import type { LeadFields } from '../src/services/intake-turn.js'
import { localDateTime } from '../src/lib/time.js'
import {
  BUSINESS_NAME,
  CASES,
  LOCAL_NOW,
  PROFILE,
  TIMEZONE,
} from './fixtures.js'
import type { EvalCase, Expect, SmsCase, VoicemailCase } from './fixtures.js'

const business = { businessName: BUSINESS_NAME }

const NEW_LEAD: LeadFields = {
  callerName: null,
  address: null,
  jobDescription: null,
  callbackTime: null,
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  urgent: false,
  serviceId: null,
  fitIssue: null,
  flags: [],
  openQuestions: [],
  safetyFlag: false,
  aiTurns: 0,
}

type Got = {
  reply?: string
  urgency: string | null
  callbackFrom: string | null
  callbackUntil: string | null
  serviceId: string | null
  fitIssue: string | null
  flag?: string | null
  cannotAnswer?: boolean
  complete?: boolean
  refusals?: string[]
}

const local = (date: Date | null) =>
  date ? localDateTime(TIMEZONE, date) : null

async function runSms(test: SmsCase): Promise<Got> {
  const localNow = test.localNow ?? LOCAL_NOW
  const history: ConversationMessage[] = [
    { direction: 'outbound', body: smsFr.firstMessage(business) },
    ...test.texts.map((body, i): ConversationMessage => ({
      direction: i % 2 === 0 ? 'inbound' : 'outbound',
      body,
    })),
  ]
  const guarded = await runGuardedIntakeTurn(
    {
      businessName: BUSINESS_NAME,
      localNow,
      businessHours: 'lun–ven 08:00–17:00',
      firstMessage: smsFr.firstMessage(business),
      profile: PROFILE,
      known: {
        callerName: null,
        address: null,
        jobDescription: null,
        callbackTime: null,
        urgency: null,
      },
    },
    history,
    {
      services: PROFILE.services,
      allowedPhones: ['+14505550000'],
      website: PROFILE.website,
      callerTexts: test.texts.filter((_, i) => i % 2 === 0),
    },
  )
  if (!guarded) throw new Error('the model could not be used')
  const last = test.texts.at(-1) ?? ''
  const { body, fields } = planTurn({
    businessName: BUSINESS_NAME,
    profile: PROFILE,
    current: NEW_LEAD,
    turn: guarded.turn,
    danger: mentionsDanger(last),
    textedIn: false,
    timezone: TIMEZONE,
    localNow,
    alreadySent: history
      .filter((m) => m.direction === 'outbound')
      .map((m) => m.body),
  })
  return {
    reply: body,
    urgency: fields.urgency,
    callbackFrom: local(fields.callbackFrom),
    callbackUntil: local(fields.callbackUntil),
    serviceId: fields.serviceId,
    fitIssue: fields.fitIssue,
    flag: guarded.turn.flag,
    cannotAnswer: guarded.turn.questions.some(
      (q) => q.answer === 'cannot_answer',
    ),
    complete: guarded.turn.complete,
    refusals: guarded.refusals,
  }
}

async function runVoicemail(test: VoicemailCase): Promise<Got> {
  const analysis = await analyzeTranscript(test.transcript, {
    localNow: test.localNow ?? LOCAL_NOW,
    timezone: TIMEZONE,
    profile: PROFILE,
  })
  if (!analysis) throw new Error('the model could not be used')
  const danger = mentionsDanger(test.transcript)
  return {
    urgency: danger ? 'emergency' : analysis.urgency,
    callbackFrom: local(analysis.callbackFrom),
    callbackUntil: local(analysis.callbackUntil),
    serviceId: analysis.serviceId,
    fitIssue: analysis.fitIssue,
  }
}

// Each failed expectation, in words.
function check(expect: Expect, got: Got): string[] {
  const failures: string[] = []
  const is = (label: string, want: unknown, have: unknown) => {
    if (want !== undefined && want !== have) {
      failures.push(`${label}: want ${String(want)}, got ${String(have)}`)
    }
  }
  is('urgency', expect.urgency, got.urgency)
  is('callbackFrom', expect.callbackFrom, got.callbackFrom)
  if (expect.callbackDay) {
    const day = (got.callbackFrom ?? got.callbackUntil ?? '').slice(0, 10)
    is('callbackDay', expect.callbackDay, day || null)
  }
  is('service', expect.serviceId, got.serviceId)
  is('fitIssue', expect.fitIssue, got.fitIssue)
  is('flag', expect.flag, got.flag)
  is('cannotAnswer', expect.cannotAnswer, got.cannotAnswer)
  is('complete', expect.complete, got.complete)
  if (expect.replyIncludes && !expect.replyIncludes.test(got.reply ?? '')) {
    failures.push(`reply should match ${String(expect.replyIncludes)}`)
  }
  if (expect.replyExcludes?.test(got.reply ?? '')) {
    failures.push(`reply should not match ${String(expect.replyExcludes)}`)
  }
  if (got.refusals && got.refusals.length > 0) {
    failures.push(`guard refused: ${got.refusals.join(', ')}`)
  }
  return failures
}

async function run(test: EvalCase) {
  try {
    const got =
      test.kind === 'sms' ? await runSms(test) : await runVoicemail(test)
    return { test, got, failures: check(test.expect, got) }
  } catch (err) {
    return { test, got: null, failures: [String(err)] }
  }
}

const filter = process.argv[2]?.toLowerCase()
const selected = CASES.filter(
  (test) => !filter || test.name.toLowerCase().includes(filter),
)
let passed = 0
for (const test of selected) {
  const result = await run(test)
  const ok = result.failures.length === 0
  if (ok) passed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${test.kind}] ${test.name}`)
  if (result.got?.reply) console.log(`      « ${result.got.reply} »`)
  for (const failure of result.failures) console.log(`      - ${failure}`)
}
const rate = selected.length ? Math.round((passed / selected.length) * 100) : 0
console.log(`\n${passed}/${selected.length} passed (${rate} %)`)
