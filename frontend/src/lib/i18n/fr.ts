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
    comingSoon: 'Vos demandes de clients apparaîtront ici.',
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
