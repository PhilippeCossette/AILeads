import { describe, expect, it } from 'vitest'
import { smsFr } from './sms.fr.js'
import type { SummaryLead } from './sms.fr.js'

const lead: SummaryLead = {
  callerPhone: '+14505551234',
  callerName: 'Marie Tremblay',
  address: 'Laval',
  jobDescription: "fuite sous l'évier",
  callbackTime: 'ce soir après 18 h',
  urgent: false,
  urgency: null,
  serviceName: null,
  fitIssue: null,
  flags: [],
  openQuestions: [],
  safetyFlag: false,
  intakeStatus: 'completed',
}

describe('smsFr.leadSummary', () => {
  it('lists the open questions and notes the flags', () => {
    const text = smsFr.leadSummary(
      {
        ...lead,
        flags: ['off_topic'],
        openQuestions: ['Est-ce le joint?', 'Venez-vous ce soir?'],
      },
      null,
    )
    expect(text.split('\n')[0]).toBe('Nouvelle demande — (hors sujet)')
    expect(text).toContain('Questions : Est-ce le joint? · Venez-vous ce soir?')
  })

  it('lists the lead details', () => {
    expect(smsFr.leadSummary(lead, null)).toBe(
      [
        'Nouvelle demande',
        'Nom : Marie Tremblay · Secteur : Laval',
        "Travaux : fuite sous l'évier",
        'Rappel : ce soir après 18 h',
        'Tél. : (450) 555-1234',
      ].join('\n'),
    )
  })

  it('flags urgent and 911 leads, and links the voicemail', () => {
    const text = smsFr.leadSummary(
      { ...lead, urgent: true, safetyFlag: true },
      'https://app.test/leads/1',
    )
    expect(text.split('\n')[0]).toBe(
      'Nouvelle demande — URGENT ⚠️ 911 mentionné',
    )
    expect(text).toContain('Message vocal : https://app.test/leads/1')
  })

  it('shows the urgency level, the service and a fit note', () => {
    const text = smsFr.leadSummary(
      {
        ...lead,
        urgent: true,
        urgency: 'today',
        serviceName: 'Plomberie',
        fitIssue: 'outside_area',
      },
      null,
    )
    expect(text.split('\n')[0]).toBe("Nouvelle demande — URGENT (aujourd'hui)")
    expect(text).toContain('Service : Plomberie')
    expect(text).toContain('À noter : hors de votre secteur')
    expect(
      smsFr.leadSummary({ ...lead, urgency: 'emergency', urgent: true }, null),
    ).toContain('— URGENCE')
    expect(
      smsFr.leadSummary({ ...lead, urgency: 'flexible' }, null),
    ).not.toContain('—')
  })

  it('marks incomplete leads and missing fields', () => {
    const text = smsFr.leadSummary(
      {
        ...lead,
        intakeStatus: 'abandoned',
        callerName: null,
        address: null,
        jobDescription: null,
        callbackTime: null,
      },
      null,
    )
    expect(text).toContain('Nouvelle demande (incomplète)')
    expect(text).toContain('Nom : non précisé · Secteur : non précisé')
  })
})

describe('smsFr.firstMessage', () => {
  it('says it is automated and how to opt out', () => {
    const text = smsFr.firstMessage({ businessName: 'Rénovations Tremblay' })
    expect(text).toContain('assistant automatisé')
    expect(text).toContain('ARRÊT')
  })
})
