import type { PriceUnit } from 'backend/src/contracts/business'
import type {
  LeadFitIssue,
  LeadFlag,
  LeadStatus,
  LeadUrgency,
} from 'backend/src/contracts/lead'
import type { Timezone } from 'backend/src/contracts/organization'
import type { LeadDetail } from '../add-lead'

// All user-facing text (Quebec French). Add `en.ts` with the same shape later.
export const fr = {
  common: {
    appName: 'Pogne',
    loading: 'Chargement…',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    saved: 'Modifications enregistrées.',
    cancel: 'Annuler',
    close: 'Fermer',
    serverError: 'Impossible de joindre le serveur. Veuillez réessayer.',
  },
  nav: {
    dashboard: 'Tableau de bord',
    leads: 'Demandes',
    phone: 'Mon numéro',
    business: 'Mon entreprise',
    settings: 'Paramètres',
    signOut: 'Se déconnecter',
    main: 'Navigation principale',
    profile: 'Menu du profil',
    theme: 'Thème',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    themeSystem: 'Système',
    newLeads: (count: number) =>
      count === 1 ? 'nouvelle demande' : 'nouvelles demandes',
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
    date: 'Date invalide.',
    website: 'Adresse de site Web invalide, par exemple monsite.ca.',
    price: 'Entrez un montant en dollars, sans décimales.',
    priceOrder: 'Le prix maximum doit être égal ou plus élevé que le minimum.',
    priceBoth: 'Entrez les deux prix, ou aucun.',
    textMax: (max: number) => `Maximum ${max} caractères.`,
    greetingMax: (max: number) => `Maximum ${max} caractères.`,
  },
  auth: {
    title: 'Bienvenue',
    subtitle: 'Connectez-vous ou créez votre compte.',
    brandFooter:
      'Conçu pour les entrepreneurs et les gens de métier du Québec.',
    tabs: { login: 'Connexion', signup: 'Inscription' },
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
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
    title: 'Configuration',
    stepOf: (step: number, total: number) => `Étape ${step} sur ${total}`,
    steps: {
      business: 'Entreprise',
      phone: 'Numéro',
      connect: 'Activation',
    },
    back: 'Retour',
    continue: 'Continuer',
    welcome: {
      kicker: 'Bienvenue',
      title: (firstName: string) => `Bienvenue, ${firstName} !`,
      lead: 'Ne perdez plus un contrat parce que vous étiez sur un chantier.',
      points: [
        {
          title: 'Chaque appel manqué reçoit une réponse',
          body: 'Votre assistant prend le message vocal et texte le client en quelques secondes.',
        },
        {
          title: 'Les détails sont notés pour vous',
          body: 'Nom, secteur, travaux et meilleur moment pour rappeler.',
        },
        {
          title: 'Un résumé clair sur votre cellulaire',
          body: 'Vous rappelez quand ça vous convient, avec toute l’information.',
        },
      ],
      cta: 'Commencer',
      duration: 'Environ 3 minutes',
    },
    business: {
      title: 'Parlez-nous de votre entreprise',
      subtitle:
        'Vos clients verront ce nom. Les heures nous aident à adapter le message.',
    },
    phone: {
      title: 'Quel numéro vos clients appellent-ils ?',
      subtitle:
        'Choisissez ce qui vous convient. Vous pourrez changer d’option plus tard dans les paramètres.',
    },
    connect: {
      title: 'Activez votre assistant',
      subtitle: 'Trois petites étapes et vos appels manqués sont couverts.',
      numberStep: 'Obtenez votre numéro',
      numberStepHint:
        'Choisissez l’indicatif de votre région. Le numéro est inclus dans votre abonnement.',
      alertStep: 'Confirmez votre cellulaire',
      alertStepHint:
        'C’est là que nous texterons le résumé de chaque nouvelle demande.',
      forwardStep: 'Activez le renvoi des appels manqués',
      businessStep: 'Faites connaître votre nouveau numéro',
      businessIntro: 'Mettez ce numéro partout où vos clients vous trouvent :',
      businessPlaces: [
        'Lettrage du camion',
        'Cartes d’affaires',
        'Fiche Google et site Web',
        'Facebook et Marketplace',
      ],
      businessNow:
        'Pour l’instant, les appels à ce numéro vont directement à votre assistant : votre cellulaire ne sonne pas.',
      done: 'Fait',
      finish: 'Terminer la configuration',
      finishing: 'Un instant…',
      later: 'Terminer plus tard',
      laterHint: 'Vous pourrez finir ces étapes dans « Mon numéro ».',
    },
    done: {
      title: 'Tout est prêt !',
      subtitle:
        'Votre assistant est en poste. Voici ce qui se passe maintenant :',
      next: [
        'Un client appelle et vous ne pouvez pas répondre.',
        'Votre assistant prend son message et le texte au besoin.',
        'Vous recevez le résumé par texto et la demande apparaît dans votre tableau de bord.',
      ],
      testTip:
        'Pour tester : appelez votre numéro d’un autre téléphone et laissez un message.',
      cta: 'Aller à mon tableau de bord',
      incomplete:
        'Il reste des étapes à faire dans « Mon numéro » pour recevoir vos premières demandes.',
    },
    error: 'Impossible d’enregistrer. Veuillez réessayer.',
  },
  phoneSetup: {
    sectionTitle: 'Configuration téléphonique',
    sectionDescription:
      'Choisissez le numéro que vos clients appellent. Vous pouvez changer d’option en tout temps.',
    pros: 'Avantages',
    cons: 'À considérer',
    selected: 'Option choisie',
    saved: 'Option enregistrée.',
    error: 'Impossible d’enregistrer votre choix. Veuillez réessayer.',
    options: {
      forward: {
        title: 'Garder mon cellulaire',
        tag: 'Le plus simple',
        summary:
          'Vos clients appellent votre cell comme d’habitude. Quand vous ne répondez pas, l’appel est renvoyé à votre assistant.',
        pros: [
          'Rien à changer : camion, cartes et fiche Google restent pareils',
          'Vous répondez comme avant, seuls les appels manqués vont à l’assistant',
          'Prêt en 2 minutes avec un code à composer',
        ],
        cons: [
          'Le renvoi doit être activé chez votre fournisseur (Bell, Vidéotron, Fizz…)',
          'Si vous refusez un appel, certains fournisseurs l’envoient à votre ancienne boîte vocale',
          'Travail et vie personnelle restent sur le même numéro',
        ],
      },
      business_number: {
        title: 'Utiliser un numéro d’affaires',
        tag: 'Le plus complet',
        summary:
          'Le numéro que nous vous donnons devient le numéro de votre entreprise. Votre cellulaire reste personnel.',
        pros: [
          'Un numéro professionnel séparé de votre cell personnel',
          'Aucun renvoi d’appel à configurer, rien ne dépend de votre fournisseur',
          'Aucun appel perdu, même si votre cell est éteint ou sans réseau',
          'Les prochaines fonctions (sonnerie sur votre cell, horaires d’appel) arrivent ici en premier',
        ],
        cons: [
          'Nouveau numéro à mettre sur le camion, les cartes et en ligne',
          'Vos clients actuels connaissent encore votre ancien numéro',
          'Pour l’instant, les appels vont directement à l’assistant : votre cell ne sonne pas',
        ],
      },
    },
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
    title: 'Tableau de bord',
    hello: (firstName: string) => `Bonjour ${firstName}`,
    subtitle: 'Voici ce que votre assistant a fait pour vous ce mois-ci.',
    setupTitle: 'Terminez la configuration',
    setupNoNumber:
      'Obtenez votre numéro pour que vos appels manqués reçoivent une réponse par texto.',
    setupNoAlertPhone:
      'Confirmez votre cellulaire pour recevoir le résumé de chaque demande.',
    setupCta: 'Configurer mon numéro',
    setupNoProfile:
      'Dites à votre assistant ce que vous faites et vos prix : il répondra mieux à vos clients.',
    setupProfileCta: 'Décrire mon entreprise',
    kpi: {
      saved: 'Appels récupérés',
      savedHint: (count: number) =>
        count === 0
          ? 'Votre premier appel récupéré s’affichera ici.'
          : count === 1
            ? 'Un appel manqué devenu une demande ce mois-ci.'
            : 'Des appels manqués devenus des demandes ce mois-ci.',
      savedBadge: 'Ce mois-ci',
      toCall: 'À rappeler',
      toCallHint: (count: number) =>
        count === 0 ? 'Vous êtes à jour.' : 'Nouvelles demandes en attente',
      won: 'Contrats gagnés',
      wonRate: (rate: number) => `${rate} % des demandes traitées`,
      wonNone: 'Marquez vos contrats « Gagnée »',
      month: 'Demandes ce mois-ci',
      usage: (count: number, limit: number) => `${count} sur ${limit} incluses`,
      trial: 'Période d’essai',
      show: 'Afficher',
    },
  },
  phone: {
    title: 'Mon numéro',
    subtitle:
      'Votre numéro, vos alertes et le message que vos clients entendent.',
    loadError: 'Impossible de charger votre numéro. Veuillez réessayer.',
    numberSection: 'Votre numéro de transfert',
    businessNumberSection: 'Votre numéro d’affaires',
    businessIntro:
      'Donnez ce numéro à vos clients : camion, cartes d’affaires, fiche Google et site Web. Quand ils appellent, votre assistant prend le message et les texte au besoin.',
    changeSetup: 'Changer d’option dans les paramètres',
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
      'Nous vous texterons le résumé de chaque demande à ce numéro. Une fois vérifié, textez ou appelez votre numéro de transfert depuis ce cellulaire pour ajouter une demande vous-même.',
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
    back: 'Tableau de bord',
    details: 'Détails de la demande',
    contact: 'Contact',
    sms: 'Texter',
    info: 'Informations',
    received: 'Reçue',
    sourceLabel: 'Origine',
    source: {
      phone: 'Appel manqué',
      manual: 'Ajoutée par vous',
    },
    intakeLabel: 'Collecte des détails',
    intake: {
      in_progress: 'En cours avec Pogne',
      completed: 'Terminée',
      abandoned: 'Client sans réponse',
    },
    urgent: 'Urgent',
    safety: '911 mentionné',
    urgencyLabel: 'Urgence',
    urgency: {
      emergency: 'Urgence',
      today: 'Aujourd’hui',
      this_week: 'Cette semaine',
      flexible: 'Flexible',
    } satisfies Record<LeadUrgency, string>,
    service: 'Service',
    fit: {
      outside_area: 'Hors de votre secteur',
      service_not_offered: 'Service non offert',
    } satisfies Record<LeadFitIssue, string>,
    fitHint:
      'Pogne a gardé la demande et a dit au client que vous confirmerez.',
    fitClear: 'Retirer',
    flags: {
      off_topic: 'Hors sujet',
      abusive: 'Propos abusifs',
    } satisfies Record<LeadFlag, string>,
    questions: 'Questions du client',
    questionsHint:
      'Pogne n’avait pas la réponse. Répondez-y quand vous rappelez.',
    fitCleared: 'Mention retirée.',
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
    cleanTranscript:
      'Transcription corrigée par Pogne (peut contenir des erreurs)',
    showOriginalTranscript: 'Voir la transcription originale',
    showCleanTranscript: 'Voir la transcription corrigée',
    conversation: 'Conversation par texto',
    noMessages: 'Aucun texto pour l’instant.',
    fromCaller: 'Client',
    fromAssistant: 'Pogne',
    receivedOn: (date: string) => `Reçue le ${date}`,
    addedOn: (date: string) => `Ajoutée le ${date}`,
    edit: 'Modifier',
    editTitle: 'Modifier la demande',
    updated: 'Demande mise à jour.',
  },
  leadForm: {
    add: 'Ajouter une demande',
    byVoice: 'Par la voix',
    byHand: 'Manuellement',
    title: 'Nouvelle demande',
    view: 'Voir',
    manualHint: 'Seul le téléphone est obligatoire.',
    voiceHint: 'Dites ces détails, dans l’ordre que vous voulez.',
    reviewTitle: 'Vérifiez la demande',
    reviewHint: 'Corrigez au besoin, puis enregistrez.',
    reminder: 'Quoi dire',
    details: {
      phone: 'Téléphone',
      name: 'Nom',
      area: 'Secteur',
      job: 'Travaux',
      callback: 'Quand rappeler',
    } satisfies Record<LeadDetail, string>,
    allHeard: 'Tous les détails y sont.',
    notHeard: 'Il manque :',
    restart: 'Recommencer',
    jobPlaceholder: 'Fuite sous l’évier de la cuisine',
    areaPlaceholder: 'Laval',
    phone: 'Téléphone du client',
    phonePlaceholder: '514 555-1234',
    phoneLocked:
      'Le numéro ne peut pas être modifié pendant la conversation par texto.',
    callbackDate: 'Date du rappel',
    callbackDay: 'Quand rappeler',
    callbackDays: {
      none: 'Non précisé',
      today: 'Aujourd’hui',
      tomorrow: 'Demain',
      other: 'Autre date',
    },
    callbackPeriod: 'Moment de la journée',
    callbackPeriods: {
      day: 'N’importe quand',
      morning: 'Matin',
      afternoon: 'Après-midi',
      evening: 'Soir',
      custom: 'Comme convenu',
    },
    callbackNote: 'Note sur le rappel',
    callbackNotePlaceholder: 'N’importe quand, sauf le mercredi',
    notGiven: 'Non précisé',
    toCheckArea: 'À vérifier : ce secteur n’est pas reconnu.',
    toCheckTime: 'À vérifier : ce moment est passé ou semble impossible.',
    created: 'Demande ajoutée.',
    invalidPhone: 'Entrez un numéro de téléphone canadien.',
    unknownService: 'Ce service n’existe plus. Choisissez-en un autre.',
    conversationOpen:
      'Une conversation par texto est en cours. Réessayez de changer le numéro dans quelques minutes.',
    example:
      'Par exemple : « Marie à Laval, fuite sous l’évier, 514 555-1234, rappeler demain matin »',
    dictationNoMic:
      'Votre navigateur ne permet pas la dictée ici. Écrivez la demande, ou utilisez le micro de votre clavier.',
    dictationLabel: 'Votre demande',
    dictationPlaceholder:
      'Marie à Laval, fuite sous l’évier, 514 555-1234, rappeler demain matin',
    micStart: 'Appuyez pour parler',
    micStop: 'Terminer',
    micContinue: 'Appuyez pour continuer',
    micListening: 'On vous écoute… Appuyez pour terminer.',
    nothingHeard: 'Nous n’avons rien entendu. Réessayez.',
    typeInstead: 'Écrire plutôt',
    done: 'Continuer',
    retry: 'Réessayer',
    fillByHand: 'Remplir à la main',
    reading: 'Pogne prépare la demande…',
    micBlocked:
      'Le micro est bloqué. Autorisez-le dans votre navigateur, ou écrivez la demande.',
    micError: 'La dictée ne fonctionne pas. Écrivez la demande.',
    draftError:
      'Nous n’avons pas pu lire votre demande. Réessayez, ou remplissez-la à la main.',
    draftTooMany: 'Trop d’essais. Réessayez dans quelques minutes.',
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
    resultCount: (count: number) =>
      count <= 1 ? `${count} demande` : `${count} demandes`,
    view: 'Affichage',
    viewTable: 'Tableau',
    viewCards: 'Cartes',
    columns: {
      client: 'Client',
      job: 'Travaux',
      area: 'Secteur',
      received: 'Reçue',
      status: 'Statut',
      actions: 'Actions',
    },
    resetFilters: 'Effacer les filtres',
    clearSearch: 'Effacer la recherche',
    filterLabel: 'Filtrer par statut',
    changeStatus: (current: string) => `Statut : ${current}. Changer le statut`,
    callClient: (phone: string) => `Appeler le ${phone}`,
    open: 'Voir la demande',
    emptyAllTitle: 'Votre premier appel récupéré arrive bientôt',
    searchLabel: 'Rechercher une demande',
    searchPlaceholder: 'Nom ou numéro',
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
    wonToast: 'C’est réglé. Au suivant.',
    statusError: 'Impossible de changer le statut. Veuillez réessayer.',
    delete: 'Supprimer la demande',
    deleteTitle: 'Supprimer cette demande?',
    deleteBody:
      'Sa conversation et son message vocal seront effacés aussi. Ça ne peut pas être annulé.',
    deleteConfirm: 'Supprimer',
    deleting: 'Suppression…',
    deleted: 'Demande supprimée',
    deleteError: 'Impossible de supprimer la demande. Veuillez réessayer.',
  },
  business: {
    title: 'Mon entreprise',
    subtitle:
      'Ce que votre assistant sait de vous. Il répond aux clients seulement avec ces informations.',
    loadError: 'Impossible de charger les informations. Veuillez réessayer.',
    profile: 'Profil',
    profileDescription:
      'Votre métier et une courte présentation aident l’assistant à comprendre les demandes.',
    trade: 'Métier',
    tradePlaceholder: 'Plombier, électricien, homme à tout faire…',
    website: 'Site Web',
    websitePlaceholder: 'monsite.ca',
    description: 'Présentation',
    descriptionPlaceholder:
      'Réparations et petites rénovations résidentielles depuis 2010.',
    descriptionCount: (count: number, max: number) => `${count} / ${max}`,
    timezone: 'Fuseau horaire',
    timezoneHint:
      'Les dates des rappels (« demain », « lundi ») sont calculées dans ce fuseau.',
    timezones: {
      'America/Toronto': 'Québec et Ontario (heure de l’Est)',
      'America/Halifax': 'Atlantique (Îles-de-la-Madeleine)',
      'America/Blanc-Sablon': 'Basse-Côte-Nord (sans heure avancée)',
      'America/St_Johns': 'Terre-Neuve',
      'America/Winnipeg': 'Centre (Manitoba)',
      'America/Regina': 'Saskatchewan',
      'America/Edmonton': 'Rocheuses (Alberta)',
      'America/Vancouver': 'Pacifique (Colombie-Britannique)',
    } satisfies Record<Timezone, string>,
    area: 'Secteur desservi',
    areaDescription:
      'Les villes où vous travaillez. Une demande d’ailleurs est gardée, avec la mention « Hors de votre secteur ».',
    areaAll: 'Aucune ville choisie : tout le Québec est accepté.',
    areaSearch: 'Ajouter une ville',
    areaSearchPlaceholder: 'Laval, Longueuil…',
    areaNoResult: (query: string) => `Aucune ville trouvée pour « ${query} ».`,
    areaRemove: (city: string) => `Retirer ${city}`,
    areaMax: (max: number) => `Maximum ${max} villes.`,
    areaCount: (count: number) =>
      count <= 1 ? `${count} ville` : `${count} villes`,
    emergencies: 'Urgences',
    emergenciesDescription:
      'Dégât d’eau, panne de chauffage, porte barrée… L’assistant le dira au client et vous recevrez une alerte.',
    emergenciesLabel: 'J’accepte les appels d’urgence',
    services: 'Services et prix',
    servicesDescription:
      'L’assistant donne un prix seulement si le client le demande, et seulement celui que vous avez écrit, comme une estimation. Pas sûr ? Donnez une fourchette.',
    servicesEmpty:
      'Aucun service pour l’instant. Ajoutez ce que vous faites, et aussi ce que vous ne faites pas.',
    serviceName: 'Service',
    serviceNamePlaceholder: 'Réparation de fuite',
    serviceOffered: 'Offert',
    serviceNotOffered: 'Non offert',
    servicePrice: 'Prix',
    priceKinds: {
      none: 'Aucun prix',
      fixed: 'Prix fixe',
      range: 'Fourchette',
    },
    priceMin: 'De',
    priceMax: 'À',
    priceAmount: 'Montant',
    priceUnit: 'Par',
    priceUnits: {
      job: 'Travail',
      hour: 'Heure',
      visit: 'Visite',
    } satisfies Record<PriceUnit, string>,
    serviceNote: 'Note pour l’assistant',
    serviceNotePlaceholder: 'Matériel en sus',
    serviceAdd: 'Ajouter un service',
    serviceRemove: (name: string) =>
      name ? `Supprimer « ${name} »` : 'Supprimer ce service',
    servicesMax: (max: number) => `Maximum ${max} services.`,
    faqs: 'Questions fréquentes',
    faqsDescription:
      'Vos réponses aux questions qu’on vous pose souvent : paiement, garantie, estimation gratuite…',
    faqsEmpty: 'Aucune question pour l’instant.',
    faqQuestion: 'Question',
    faqQuestionPlaceholder: 'Faites-vous les estimations gratuitement ?',
    faqAnswer: 'Votre réponse',
    faqAnswerPlaceholder: 'Oui, dans tout mon secteur.',
    faqAdd: 'Ajouter une question',
    faqRemove: 'Supprimer cette question',
    faqsMax: (max: number) => `Maximum ${max} questions.`,
    hours: 'Nom et heures d’ouverture',
    preview: 'Tester mon assistant',
    previewDescription:
      'Écrivez comme un client. Votre assistant répond avec ce qui est enregistré ci-dessus. Aucun texto n’est envoyé.',
    previewPlaceholder: 'Bonjour, j’ai une fuite sous l’évier…',
    previewSend: 'Envoyer',
    previewThinking: 'L’assistant écrit…',
    previewRestart: 'Recommencer',
    previewDone:
      'La conversation est terminée : le propriétaire recevrait maintenant le résumé.',
    previewMax: 'Fin de l’essai. Recommencez pour une nouvelle conversation.',
    previewError: 'L’assistant n’a pas pu répondre. Réessayez.',
    previewTooMany: 'Trop d’essais. Réessayez dans une heure.',
    previewClient: 'Vous (client)',
    previewAssistant: 'Assistant',
    previewUnderstood: 'Ce que l’assistant a compris',
    previewNothingYet: 'Rien pour l’instant.',
    previewSaveFirst:
      'Enregistrez vos changements ci-dessus pour que l’assistant les utilise.',
    saveError: 'Impossible d’enregistrer. Vérifiez les champs et réessayez.',
    unsaved: 'Modifications non enregistrées',

    // AI pre-fill from the website
    prefill: 'Préremplir avec l’IA',
    prefillTitle: 'Préremplir avec votre site Web',
    prefillDescription:
      'L’IA lit votre site et suggère votre métier, vos villes, vos services et vos réponses. Elle remplit seulement les champs vides. Rien n’est enregistré avant que vous vérifiiez.',
    prefillWebsite: 'Adresse de votre site',
    prefillSubmit: 'Lire mon site',
    prefillSteps: [
      'Lecture de votre site…',
      'Recherche de vos services et de vos prix…',
      'Préparation des suggestions…',
    ],
    prefillWait: 'Ça peut prendre jusqu’à une minute.',
    prefillUnreadable:
      'Impossible de lire ce site. Vérifiez l’adresse et réessayez.',
    prefillTooMany:
      'Vous avez fait plusieurs essais. Réessayez dans une heure.',
    prefillError: 'La lecture du site n’a pas fonctionné. Réessayez.',
    prefillNothing: 'Rien de nouveau trouvé sur votre site.',
    prefillDone: (count: number) =>
      count === 1
        ? '1 suggestion ajoutée. Vérifiez-la, puis enregistrez.'
        : `${count} suggestions ajoutées. Vérifiez-les, puis enregistrez.`,
    prefillReview:
      'Les suggestions de l’IA sont surlignées. Acceptez ou retirez chacune, puis enregistrez chaque section.',
    prefillSources: 'Pages lues :',
    prefillClose: 'Fermer',
    suggestion: 'Suggestion IA',
    suggestionAccept: 'Accepter',
    suggestionRemove: 'Retirer',
    suggestionsPending:
      'Les suggestions non acceptées ne sont pas enregistrées.',
    suggestedCities: 'Villes suggérées par l’IA',
    suggestionAddAll: 'Tout ajouter',
    suggestionAcceptAll: 'Tout accepter',
    suggestedHours: 'Heures trouvées sur votre site',
    suggestedHoursHint:
      'Accepter les met dans le formulaire. Cliquez ensuite sur Enregistrer.',
    suggestionAddCity: (city: string) => `Ajouter ${city}`,
    suggestionRemoveCity: (city: string) => `Retirer la suggestion ${city}`,
    suggestedEmergencies: 'Votre site mentionne les appels d’urgence.',
  },
  settings: {
    title: 'Paramètres',
    subtitle: 'Gérez votre compte, votre entreprise et vos préférences.',
    account: 'Mon compte',
    business: 'Mon entreprise',
    businessMoved:
      'Le nom, les heures, les services et les prix sont maintenant dans « Mon entreprise ».',
    businessLink: 'Ouvrir Mon entreprise',
    danger: 'Zone dangereuse',
    reminder: 'Rappel de fin de journée',
    reminderDescription:
      'À la fermeture, nous vous textons pour vous rappeler d’ajouter les appels auxquels vous avez répondu. Répondez au texto avec les détails pour créer la demande.',
    reminderLabel: 'Recevoir le rappel les jours ouvrables',
    reminderError: 'Impossible de changer ce réglage. Veuillez réessayer.',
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
