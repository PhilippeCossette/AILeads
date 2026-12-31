import { escapeHtml } from '../lib/html.js'
import type { Email } from './email.service.js'

const APP_NAME = 'AiLeads'

type Recipient = { email: string; name: string }

function layout(
  name: string,
  paragraphs: string[],
  cta: { label: string; url: string },
): string {
  const body = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
  return `<!doctype html><html lang="fr-CA"><body style="font-family:sans-serif;line-height:1.5">
<p>Bonjour ${escapeHtml(name)},</p>${body}
<p><a href="${escapeHtml(cta.url)}" style="display:inline-block;padding:10px 16px;background:#06120f;color:#faf6ef;text-decoration:none;border-radius:6px">${escapeHtml(cta.label)}</a></p>
<p style="color:#59605b;font-size:12px">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur&nbsp;: ${escapeHtml(cta.url)}</p>
<p>— L’équipe ${APP_NAME}</p></body></html>`
}

function text(name: string, paragraphs: string[], url: string): string {
  return [
    `Bonjour ${name},`,
    '',
    ...paragraphs,
    '',
    url,
    '',
    `— L’équipe ${APP_NAME}`,
  ].join('\n')
}

export function verificationEmail(user: Recipient, url: string): Email {
  const paragraphs = [
    `Merci de vous être inscrit à ${APP_NAME}. Pour activer votre compte, confirmez votre adresse courriel.`,
    'Ce lien expire dans 1 heure. Si vous n’avez pas créé de compte, ignorez ce courriel.',
  ]
  return {
    to: user.email,
    subject: `Confirmez votre adresse courriel – ${APP_NAME}`,
    text: text(user.name, paragraphs, url),
    html: layout(user.name, paragraphs, {
      label: 'Confirmer mon courriel',
      url,
    }),
  }
}

export function resetPasswordEmail(user: Recipient, url: string): Email {
  const paragraphs = [
    'Nous avons reçu une demande de réinitialisation de votre mot de passe.',
    'Ce lien expire dans 1 heure. Si vous n’êtes pas à l’origine de cette demande, ignorez ce courriel : votre mot de passe ne changera pas.',
  ]
  return {
    to: user.email,
    subject: `Réinitialiser votre mot de passe – ${APP_NAME}`,
    text: text(user.name, paragraphs, url),
    html: layout(user.name, paragraphs, {
      label: 'Choisir un nouveau mot de passe',
      url,
    }),
  }
}

// Email change, step 2: sent to the NEW address after the old one confirmed.
export function newEmailVerificationEmail(user: Recipient, url: string): Email {
  const paragraphs = [
    `Vous avez demandé à utiliser cette adresse (${user.email}) pour votre compte ${APP_NAME}. Cliquez sur le lien ci-dessous pour terminer le changement.`,
    'Ce lien expire dans 1 heure. Si vous n’êtes pas à l’origine de cette demande, ignorez ce courriel.',
  ]
  return {
    to: user.email,
    subject: `Confirmez votre nouvelle adresse courriel – ${APP_NAME}`,
    text: text(user.name, paragraphs, url),
    html: layout(user.name, paragraphs, {
      label: 'Confirmer ma nouvelle adresse',
      url,
    }),
  }
}

// Email change, step 1: sent to the CURRENT (old) address to approve the change.
export function changeEmailConfirmationEmail(
  user: Recipient,
  newEmail: string,
  url: string,
): Email {
  const paragraphs = [
    `Une demande a été faite pour remplacer l’adresse courriel de votre compte par ${newEmail}.`,
    'Pour confirmer ce changement, cliquez sur le lien ci-dessous. Si vous n’êtes pas à l’origine de cette demande, ignorez ce courriel et changez votre mot de passe.',
  ]
  return {
    to: user.email,
    subject: `Confirmez le changement d’adresse courriel – ${APP_NAME}`,
    text: text(user.name, paragraphs, url),
    html: layout(user.name, paragraphs, {
      label: 'Confirmer le changement',
      url,
    }),
  }
}
