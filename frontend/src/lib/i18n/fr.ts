import type { LeadStatus } from 'backend/src/contracts/lead'

// All user-facing text (Quebec French). Add `en.ts` with the same shape later.
export const fr = {
  common: {
    appName: 'AiLeads',
    loading: 'Chargement…',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    saved: 'Modifications enregistrées.',
    cancel: 'Annuler',
    serverError: 'Impossible de joindre le serveur. Veuillez réessayer.',
  },
  nav: {
    dashboard: 'Tableau de bord',
    phone: 'Mon numéro',
    settings: 'Paramètres',
    signOut: 'Se déconnecter',
  },
  validation: {
    required: 'Ce champ est obligatoire.',
    email: 'Adresse courriel invalide.',
    passwordMin: 'Au moins 8 caractères.',
    passwordMax: 'Le mot de passe est trop long.',
    passwordsMismatch: 'Les mots de passe ne correspondent pas.',
    nameMax: 'Ce nom est trop long.',
    time: 'Heure invalide.',
    closesAfterOpens: 'L’heure de fermeture doit être après l’ouverture.',
    phone: 'Entrez un numéro à 10 chiffres, par exemple 514 555-1234.',
    code: 'Le code contient 6 chiffres.',
    greetingMax: (max: number) => `Maximum ${max} caractères.`,
  },
  auth: {
    title: 'Bienvenue',
    subtitle: 'Connectez-vous ou créez votre compte.',
    tabs: { login: 'Connexion', signup: 'Inscription' },
    fields: {
      name: 'Nom complet',
      email: 'Courriel',
      password: 'Mot de passe',
      newPassword: 'Nouveau mot de passe',
      confirmPassword: 'Confirmer le mot de passe',
      currentPassword: 'Mot de passe actuel',
    },
    passwordHint: 'Au moins 8 caractères.',
    submit: { login: 'Se connecter', signup: 'Créer mon compte' },
    submitting: 'Un instant…',
    forgotPasswordLink: 'Mot de passe oublié ?',
    emailNotVerified:
      'Vous devez confirmer votre adresse courriel avant de vous connecter.',
    resendVerification: 'Renvoyer le courriel de confirmation',
    errors: {
      INVALID_EMAIL_OR_PASSWORD: 'Courriel ou mot de passe invalide.',
      USER_ALREADY_EXISTS: 'Un compte existe déjà avec ce courriel.',
      USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
        'Un compte existe déjà avec ce courriel.',
      INVALID_EMAIL: 'Adresse courriel invalide.',
      INVALID_PASSWORD: 'Mot de passe invalide.',
      PASSWORD_TOO_SHORT:
        'Le mot de passe doit contenir au moins 8 caractères.',
      PASSWORD_TOO_LONG: 'Le mot de passe est trop long.',
      EMAIL_NOT_VERIFIED:
        'Vous devez confirmer votre adresse courriel avant de vous connecter.',
      INVALID_TOKEN: 'Ce lien n’est pas valide ou a déjà été utilisé.',
      TOKEN_EXPIRED: 'Ce lien a expiré. Veuillez en demander un nouveau.',
      SESSION_NOT_FRESH:
        'Pour votre sécurité, déconnectez-vous puis reconnectez-vous avant de réessayer.',
      SESSION_EXPIRED:
        'Pour votre sécurité, déconnectez-vous puis reconnectez-vous avant de réessayer.',
      EMAIL_CAN_NOT_BE_UPDATED:
        'Cette adresse courriel ne peut pas être utilisée.',
      tooManyRequests: 'Trop de tentatives. Réessayez dans quelques minutes.',
      generic: 'Une erreur est survenue. Veuillez réessayer.',
    },
  },
  verifyEmail: {
    title: 'Vérifiez vos courriels',
    body: (email: string) =>
      `Nous avons envoyé un lien de confirmation à ${email}. Cliquez sur le lien pour activer votre compte.`,
    bodyNoEmail:
      'Nous vous avons envoyé un lien de confirmation. Cliquez sur le lien pour activer votre compte.',
    resend: 'Renvoyer le courriel',
    resendIn: (seconds: number) => `Renvoyer dans ${seconds} s`,
    resent: 'Courriel renvoyé.',
    backToLogin: 'Retour à la connexion',
  },
  forgotPassword: {
    title: 'Mot de passe oublié',
    subtitle:
      'Entrez votre courriel. Si un compte existe, vous recevrez un lien pour choisir un nouveau mot de passe.',
    submit: 'Envoyer le lien',
    sent: 'Si un compte existe pour cette adresse, un courriel vous a été envoyé.',
    backToLogin: 'Retour à la connexion',
  },
  resetPassword: {
    title: 'Nouveau mot de passe',
    submit: 'Changer le mot de passe',
    success:
      'Votre mot de passe a été changé. Vous pouvez maintenant vous connecter.',
    invalidLink: 'Ce lien n’est pas valide ou a expiré.',
    requestNewLink: 'Demander un nouveau lien',
    goToLogin: 'Se connecter',
  },
  onboarding: {
    title: 'Votre entreprise',
    subtitle:
      'Dernière étape : parlez-nous de votre entreprise. Vous pourrez modifier ces informations plus tard.',
    submit: 'Terminer',
  },
  organization: {
    nameLabel: 'Nom de l’entreprise',
    namePlaceholder: 'Rénovations Tremblay',
    hoursLegend: 'Heures d’ouverture',
    hoursDescription:
      'En dehors de ces heures, le message envoyé aux clients pourra être différent.',
    open: 'Ouvert',
    closed: 'Fermé',
    opensAt: 'Ouverture',
    closesAt: 'Fermeture',
    days: {
      1: 'Lundi',
      2: 'Mardi',
      3: 'Mercredi',
      4: 'Jeudi',
      5: 'Vendredi',
      6: 'Samedi',
      7: 'Dimanche',
    } as Record<number, string>,
  },
  dashboard: {
    hello: (name: string) => `Bonjour ${name}`,
    business: (name: string) => `Entreprise : ${name}`,
    setupTitle: 'Terminez la configuration',
    setupNoNumber:
      'Obtenez votre numéro pour que vos appels manqués reçoivent une réponse par texto.',
    setupNoAlertPhone:
      'Confirmez votre cellulaire pour recevoir le résumé de chaque demande.',
    setupCta: 'Configurer mon numéro',
  },
  phone: {
    title: 'Mon numéro',
    loadError: 'Impossible de charger votre numéro. Veuillez réessayer.',
    numberSection: 'Votre numéro de transfert',
    intro:
      'Gardez votre numéro actuel : vos clients continuent d’appeler votre cellulaire. Les appels manqués sont transférés vers le numéro ci-dessous. Le client peut laisser un message vocal, et il reçoit un texto seulement s’il manque des détails.',
    areaCode: 'Indicatif régional',
    getNumber: 'Obtenir mon numéro',
    gettingNumber: 'Achat du numéro…',
    numberReady: 'Votre numéro est prêt.',
    devOnly: 'L’achat de numéros n’est pas encore disponible. Revenez bientôt.',
    noNumberAvailable:
      'Aucun numéro n’est disponible pour cet indicatif. Essayez-en un autre.',
    yourNumber: 'Votre numéro',
    forwardingSection: 'Transfert d’appel',
    forwardingIntro:
      'Sur votre cellulaire, composez ce code pour transférer vers ce numéro les appels auxquels vous ne répondez pas. Votre téléphone affichera un message de confirmation.',
    forwardingAll: 'Tout activer (recommandé)',
    forwardingOneByOne: 'Ou un à la fois :',
    forwardingDeclineTip:
      'Important : pour ignorer un appel, appuyez une fois sur le bouton du volume (ou le bouton latéral) au lieu de refuser. Si vous refusez l’appel, la plupart des fournisseurs l’envoient directement à votre boîte vocale habituelle.',
    forwardingNoAnswer: 'Sans réponse',
    forwardingBusy: 'Ligne occupée',
    forwardingUnreachable: 'Cellulaire éteint ou hors réseau',
    forwardingTurnOff: 'Pour tout désactiver',
    forwardingNote:
      'Ces codes fonctionnent chez la plupart des fournisseurs. En cas de doute, contactez votre fournisseur (Bell, Vidéotron, Rogers, Telus, Fizz…).',
    forwardingTest:
      'Pour tester : appelez votre cellulaire d’un autre téléphone et ne répondez pas.',
    greetingSection: 'Message d’accueil de la boîte vocale',
    greetingDescription:
      'Vos clients entendent ce message quand vous ne répondez pas. Enregistrez-le avec votre voix ou utilisez la voix intégrée.',
    ownVoice: 'Votre voix',
    ownVoiceIntro:
      'Nous appelons votre cellulaire. Appuyez sur le 1, parlez après le bip, puis appuyez sur le carré (#).',
    ownVoiceActive: 'Vos clients entendent cet enregistrement.',
    ownVoiceCall: 'M’appeler pour enregistrer',
    ownVoiceAgain: 'Réenregistrer',
    ownVoiceDelete: 'Supprimer et utiliser la voix intégrée',
    ownVoiceWaiting:
      'Nous vous appelons. Votre enregistrement s’affichera ici dans quelques secondes après l’appel.',
    ownVoiceSaved: 'Votre message d’accueil est enregistré.',
    ownVoiceDeleted: 'Enregistrement supprimé.',
    builtInVoice: 'Voix intégrée',
    greetingLabel: 'Message d’accueil',
    greetingCount: (count: number, max: number) => `${count} / ${max}`,
    greetingReset: 'Revenir au message par défaut',
    greetingSaved: 'Message d’accueil enregistré.',
    alertSection: 'Cellulaire pour les alertes',
    alertDescription:
      'Nous vous texterons le résumé de chaque demande à ce numéro.',
    alertPhoneLabel: 'Votre cellulaire',
    alertPhonePlaceholder: '514 555-1234',
    sendCode: 'Envoyer le code',
    codeSent: (phone: string) => `Code envoyé au ${phone}.`,
    codeLabel: 'Code reçu par texto',
    verify: 'Vérifier',
    verified: 'Vérifié',
    notVerified: 'Non vérifié',
    phoneVerified: 'Cellulaire vérifié.',
    change: 'Modifier',
    useAnotherNumber: 'Utiliser un autre numéro',
    needNumberFirst: 'Obtenez d’abord votre numéro de texto.',
    errors: {
      invalidPhone: 'Entrez un numéro de cellulaire canadien.',
      invalidCode: 'Code invalide ou expiré.',
      tooManyCodes: 'Trop de codes envoyés. Réessayez dans quelques minutes.',
      cellNotVerified: 'Vérifiez d’abord votre cellulaire ci-dessus.',
      callTooSoon: 'Attendez une minute avant le prochain appel.',
    },
  },
  lead: {
    title: 'Demande',
    loadError: 'Impossible de charger cette demande.',
    notFound: 'Cette demande n’existe pas ou n’est plus disponible.',
    backToDashboard: 'Retour au tableau de bord',
    urgent: 'Urgent',
    safety: '911 mentionné',
    inProgress: 'Conversation en cours',
    incomplete: 'Incomplète',
    name: 'Nom',
    area: 'Secteur',
    job: 'Travaux',
    callback: 'Rappel',
    phone: 'Téléphone',
    notGiven: 'Non précisé',
    call: 'Appeler',
    voicemail: 'Message vocal',
    voicemailDuration: (seconds: number) => `${seconds} s`,
    autoTranscript: 'Transcription automatique (peut contenir des erreurs)',
    conversation: 'Conversation par texto',
    noMessages: 'Aucun texto pour l’instant.',
    fromCaller: 'Client',
    fromAssistant: 'Assistant',
    receivedOn: (date: string) => `Reçue le ${date}`,
  },
  leads: {
    // French uses the singular for 0 and 1.
    monthCount: (count: number) =>
      count <= 1
        ? `${count} demande ce mois-ci`
        : `${count} demandes ce mois-ci`,
    title: 'Mes demandes',
    all: 'Toutes',
    status: {
      new: 'Nouvelle',
      contacted: 'Contactée',
      won: 'Gagnée',
      lost: 'Perdue',
    } satisfies Record<LeadStatus, string>,
    statusPlural: {
      new: 'Nouvelles',
      contacted: 'Contactées',
      won: 'Gagnées',
      lost: 'Perdues',
    } satisfies Record<LeadStatus, string>,
    searchLabel: 'Rechercher une demande',
    searchPlaceholder: 'Rechercher un nom ou un numéro',
    loadError: 'Impossible de charger vos demandes.',
    retry: 'Réessayer',
    emptyAll:
      'Aucune demande pour l’instant. Quand un appel est manqué, elle apparaîtra ici.',
    emptyStatus: 'Aucune demande dans cette catégorie.',
    emptySearch: (query: string) => `Aucun résultat pour « ${query} ».`,
    loadMore: 'Charger plus',
    loadingMore: 'Chargement…',
    justNow: 'à l’instant',
    voicemail: 'Message vocal',
    noJob: 'Travaux non précisés',
    statusLabel: 'Statut',
    statusUpdated: 'Statut mis à jour',
    statusError: 'Impossible de changer le statut. Veuillez réessayer.',
    delete: 'Supprimer la demande',
    deleteTitle: 'Supprimer cette demande?',
    deleteBody:
      'La demande, la conversation par texto et le message vocal seront supprimés définitivement.',
    deleteConfirm: 'Supprimer',
    deleting: 'Suppression…',
    deleted: 'Demande supprimée',
    deleteError: 'Impossible de supprimer la demande. Veuillez réessayer.',
  },
  settings: {
    title: 'Paramètres',
    account: 'Mon compte',
    business: 'Mon entreprise',
    danger: 'Zone dangereuse',
    nameSection: 'Nom',
    emailSection: 'Adresse courriel',
    currentEmail: (email: string) => `Adresse actuelle : ${email}`,
    newEmail: 'Nouvelle adresse courriel',
    changeEmailSubmit: 'Changer de courriel',
    changeEmailSent:
      'Un courriel de confirmation a été envoyé à votre adresse actuelle. Suivez le lien, puis confirmez la nouvelle adresse.',
    emailChangeStep:
      'Merci ! Si vous venez de confirmer depuis votre ancienne adresse, un lien a été envoyé à la nouvelle. Votre adresse sera mise à jour dès que vous cliquerez sur ce lien.',
    passwordSection: 'Mot de passe',
    changePasswordSubmit: 'Changer le mot de passe',
    passwordChanged:
      'Mot de passe changé. Vos autres appareils ont été déconnectés.',
    deleteAccount: 'Supprimer mon compte',
    deleteDescription:
      'Votre compte, votre entreprise et toutes leurs données seront supprimés définitivement. Cette action est irréversible.',
    deleteConfirmTitle: 'Supprimer votre compte ?',
    deleteConfirmBody:
      'Entrez votre mot de passe pour confirmer. Toutes vos données seront supprimées définitivement.',
    deleteConfirmSubmit: 'Supprimer définitivement',
  },
}
