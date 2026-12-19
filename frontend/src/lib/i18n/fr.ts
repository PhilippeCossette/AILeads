// All user-facing text (Quebec French). Add `en.ts` with the same shape later.
export const fr = {
  common: {
    appName: 'AiLeads',
    loading: 'Chargement…',
  },
  auth: {
    title: 'Bienvenue',
    subtitle: 'Connectez-vous ou créez votre compte.',
    tabs: { login: 'Connexion', signup: 'Inscription' },
    fields: {
      name: 'Nom complet',
      email: 'Courriel',
      password: 'Mot de passe',
    },
    passwordHint: 'Au moins 8 caractères.',
    submit: { login: 'Se connecter', signup: 'Créer mon compte' },
    submitting: 'Un instant…',
    errors: {
      INVALID_EMAIL_OR_PASSWORD: 'Courriel ou mot de passe invalide.',
      USER_ALREADY_EXISTS: 'Un compte existe déjà avec ce courriel.',
      USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
        'Un compte existe déjà avec ce courriel.',
      INVALID_EMAIL: 'Adresse courriel invalide.',
      PASSWORD_TOO_SHORT:
        'Le mot de passe doit contenir au moins 8 caractères.',
      PASSWORD_TOO_LONG: 'Le mot de passe est trop long.',
      tooManyRequests: 'Trop de tentatives. Réessayez dans quelques minutes.',
      generic: 'Une erreur est survenue. Veuillez réessayer.',
    },
  },
  home: {
    loggedInAs: (name: string) => `Connecté en tant que ${name}`,
    signOut: 'Se déconnecter',
    loggedOut: 'Vous n’êtes pas connecté.',
    goToAuth: 'Se connecter ou créer un compte',
    error: 'Impossible de joindre le serveur.',
  },
}
