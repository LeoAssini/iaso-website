export type Language = 'fr' | 'en'

const translations = {
  fr: {
    nav: {
      home: 'Accueil',
      about: 'À propos',
      vote: 'Mème du mois',
      winners: 'Palmarès',
      login: 'Connexion',
    },
    hero: {
      badge: 'Programme de maîtrise',
      titleStart: 'Intelligence',
      titleAccent: 'artificielle',
      titleEnd: 'et société',
      description:
        "Un programme interdisciplinaire qui explore les enjeux sociaux, éthiques et politiques de l'intelligence artificielle.",
      cta1: 'En savoir plus',
      cta2: 'Mème du mois →',
    },
    about: {
      badge: 'Le programme',
      title: "À propos d'IASO",
      description:
        "Le programme IASO forme des professionnels capables de comprendre, analyser et agir sur les transformations profondes induites par l'intelligence artificielle dans nos sociétés.",
      highlights: [
        {
          icon: '🧠',
          title: 'Interdisciplinaire',
          description:
            "À la croisée de l'informatique, des sciences sociales et de la philosophie.",
        },
        {
          icon: '⚖️',
          title: 'Éthique & société',
          description:
            "Analyse critique des impacts sociaux, politiques et éthiques de l'IA.",
        },
        {
          icon: '🔬',
          title: 'Recherche appliquée',
          description: 'Des projets concrets ancrés dans des problématiques contemporaines.',
        },
      ],
    },
    memeTeaser: {
      badge: 'Chaque mois',
      title: 'Le mème du mois',
      description:
        'Votez pour votre mème préféré parmi la sélection du mois. Connectez-vous, faites votre choix, et découvrez le grand gagnant à la fin du mois.',
      cta1: 'Voter maintenant',
      cta2: 'Voir le palmarès',
    },
    footer: {
      programName: 'Intelligence artificielle et société',
      subtitle: 'Programme de maîtrise',
    },
    login: {
      title: 'Connexion',
      description: 'Connectez-vous pour voter chaque mois.',
      google: 'Continuer avec Google',
      github: 'Continuer avec GitHub',
    },
    profile: {
      title: 'Mon profil',
      memes: 'Mes mèmes',
      noMemes: "Aucun mème ne vous est attribué pour l'instant.",
      signOut: 'Déconnexion',
    },
  },

  en: {
    nav: {
      home: 'Home',
      about: 'About',
      vote: 'Meme of the month',
      winners: 'Winners',
      login: 'Sign in',
    },
    hero: {
      badge: "Master's Program",
      titleStart: 'Artificial',
      titleAccent: 'intelligence',
      titleEnd: 'and society',
      description:
        'An interdisciplinary program exploring the social, ethical, and political challenges of artificial intelligence.',
      cta1: 'Learn more',
      cta2: 'Meme of the month →',
    },
    about: {
      badge: 'The program',
      title: 'About IASO',
      description:
        'The IASO program trains professionals capable of understanding, analyzing, and acting on the profound transformations brought about by artificial intelligence in our societies.',
      highlights: [
        {
          icon: '🧠',
          title: 'Interdisciplinary',
          description:
            'At the intersection of computer science, social sciences, and philosophy.',
        },
        {
          icon: '⚖️',
          title: 'Ethics & society',
          description: 'Critical analysis of the social, political, and ethical impacts of AI.',
        },
        {
          icon: '🔬',
          title: 'Applied research',
          description: 'Concrete projects grounded in contemporary issues.',
        },
      ],
    },
    memeTeaser: {
      badge: 'Every month',
      title: 'Meme of the month',
      description:
        "Vote for your favourite meme from this month's selection. Log in, make your pick, and find out who wins at the end of the month.",
      cta1: 'Vote now',
      cta2: 'See the winners',
    },
    footer: {
      programName: 'Artificial intelligence and society',
      subtitle: "Master's program",
    },
    login: {
      title: 'Sign in',
      description: 'Sign in to vote each month.',
      google: 'Continue with Google',
      github: 'Continue with GitHub',
    },
    profile: {
      title: 'My profile',
      memes: 'My memes',
      noMemes: 'No memes attributed to you yet.',
      signOut: 'Sign out',
    },
  },
} as const

export default translations
