import crypto from 'node:crypto';
import type {
  ActionInitiative,
  AdminUser,
  AlliageEvent,
  AlmanachProposal,
  Article,
  Author,
  CategoryItem,
  ContactMessage,
  DomainItem,
  MediaAsset,
  Member,
  MembershipApplication,
  NewsletterSubscriber,
  PageContent,
  PressRelease,
  SeoSettings,
  SiteSettings,
  TimelineMilestone,
} from '../shared/types';

export interface StoredAdminUser extends AdminUser {
  passwordHash: string;
}

export interface DatabaseState {
  siteSettings: SiteSettings;
  seoSettings: SeoSettings;
  domains: DomainItem[];
  timeline: TimelineMilestone[];
  pages: PageContent[];
  categories: CategoryItem[];
  authors: Author[];
  articles: Article[];
  members: Member[];
  actions: ActionInitiative[];
  proposals: AlmanachProposal[];
  events: AlliageEvent[];
  pressReleases: PressRelease[];
  applications: MembershipApplication[];
  contacts: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  media: MediaAsset[];
  users: StoredAdminUser[];
}

export function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const IMG_HERO = '/src/assets/images/hero_paris_rabat_bridge_1794663501715.jpg';
const IMG_RABAT = '/src/assets/images/action_palais_rabat_1794663504529.jpg';
const IMG_CULTURE = '/src/assets/images/action_culture_arts_1794663503394.jpg';
const IMG_JEUNESSE =
  '/src/assets/images/action_jeunesse_entrepreneuriat_1794663504723.jpg';
const IMG_ALMANACH =
  '/src/assets/images/almanach_editorial_desk_1794663505348.jpg';

const IMG_AUDIENCE_AZOULAY =
  '/assets/alliage/rencontre-alliage-andre-azoulay-9e7bfda1.jpg';
const IMG_FORUM_MED =
  '/assets/alliage/alliage-au-forum-euro-mediterraneen-des-jeunes-leaders-061aec06.jpg';
const IMG_MEHDI_ALAOUI =
  '/assets/alliage/mehdi-alaoui-rejoint-alliage-051fa827.jpg';
const IMG_RENCONTRE_ALLIAGE =
  '/assets/alliage/whatsapp-image-2026-09-10-at-20-06-53-1b1af5d6.jpg';
const IMG_BENAZZI = '/assets/alliage/abdelatif-benazzi-54555928.jpg';
const IMG_EL_GRANDE_TOTO = '/assets/alliage/el-grande-toto-ad7d6b3b.jpg';
const IMG_ROI_MACRON =
  '/assets/alliage/le-roi-mohammed-vi-et-emmanuel-macron-19f1a3d0.jpg';
const IMG_SUPPORTERS = '/assets/alliage/supportes-football-18275407.jpg';
const IMG_BARROT_BOURITA =
  '/assets/alliage/jean-noel-barrot-et-nasser-bourita-3025b36b.jpg';

export function createInitialSeed(): DatabaseState {
  const defaultDemoPass = process.env.ADMIN_DEMO_PASSWORD || 'Alliage2026!';

  return {
    siteSettings: {
      brandName: 'ALLIAGE',
      slogan: 'Deux Nations. Une Ambition.',
      foundingPrinciple:
        'Les traités se signent entre États. Les relations durables se tissent entre les personnes.',
      contactEmail: 'contact@alliage.net',
      pressEmail: 'contact@alliage.net',
      phone: '+212 6 60 21 03 52',
      publicationDirector: 'Mehdi Heurteloup',
      hostInfo: 'ADK Media — Casablanca, Maroc',
      socialLinks: {
        linkedin: 'https://www.linkedin.com',
        instagram: 'https://www.instagram.com/alliageofficial/',
        x: 'https://x.com',
        facebook: 'https://www.facebook.com',
      },
      defaultLanguage: 'fr',
      arabicReady: false,
    },
    seoSettings: {
      siteName: 'ALLIAGE',
      canonicalBaseUrl: 'https://alliage.net',
      defaultTitle: 'ALLIAGE — Deux Nations. Une Ambition.',
      defaultDescription:
        'Réseau indépendant de la société civile rapprochant le Maroc et la France à travers la culture, la diplomatie citoyenne, la jeunesse, le sport et l’entrepreneuriat.',
      redirects: [
        {
          id: 'redir-1',
          fromPath: '/a-propos-alliage',
          toPath: '/a-propos',
          statusCode: 301,
        },
        {
          id: 'redir-2',
          fromPath: '/presse',
          toPath: '/espace-presse',
          statusCode: 301,
        },
      ],
    },
    domains: [
      {
        id: 'culture',
        name: 'Culture',
        description:
          'Patrimoine, création artistique, festivals et échanges d’artistes entre les deux rives.',
        imageUrl: IMG_CULTURE,
        imageAlt: 'Espace d’exposition culturelle franco-marocaine',
      },
      {
        id: 'sport',
        name: 'Sport',
        description:
          'Clubs, grands événements, formation et sport amateur comme vecteur de fraternité.',
        imageUrl: IMG_SUPPORTERS,
        imageAlt: 'Supporters et ferveur sportive partagée entre le Maroc et la France',
      },
      {
        id: 'jeunesse',
        name: 'Jeunesse',
        description:
          'Éducation, apprentissage, transmission, accompagnement des talents et ouverture.',
        imageUrl: IMG_FORUM_MED,
        imageAlt: 'Jeunes leaders et membres d’ALLIAGE au Forum Euro-Méditerranéen',
      },
      {
        id: 'emploi',
        name: 'Emploi',
        description:
          'Création d’entreprise, investissement et mobilité des talents.',
        imageUrl: IMG_JEUNESSE,
        imageAlt: 'Dialogue sur l’entrepreneuriat et la mobilité des compétences',
      },
      {
        id: 'associatif',
        name: 'Associatif',
        description:
          'Solidarité, actions d’urgence et engagement de terrain.',
        imageUrl: IMG_RENCONTRE_ALLIAGE,
        imageAlt: 'Rencontre des acteurs associatifs du réseau ALLIAGE',
      },
      {
        id: 'citoyennete',
        name: 'Citoyenneté',
        description:
          'Mémoire partagée, rôle de la diaspora et dialogue civique.',
        imageUrl: IMG_AUDIENCE_AZOULAY,
        imageAlt: 'Délégation ALLIAGE reçue au Palais Royal de Rabat pour le dialogue citoyen',
      },
      {
        id: 'social',
        name: 'Social',
        description:
          'Insertion professionnelle, logement et accès aux soins.',
        imageUrl: IMG_JEUNESSE,
        imageAlt: 'Initiatives sociales et insertion professionnelle',
      },
      {
        id: 'sante',
        name: 'Santé',
        description:
          'Prévention, échanges hospitaliers et formation des personnels soignants.',
        imageUrl: IMG_HERO,
        imageAlt: 'Coopération médicale et échanges hospitaliers',
      },
    ],
    timeline: [
      {
        id: 'ms-1',
        date: '28 août 2026',
        title: 'Fondation du réseau ALLIAGE',
        description:
          'Douze personnalités issues de la société civile, de la culture, du sport, de la tech, des médias et du secteur associatif posent les bases d’un réseau indépendant dédié au rapprochement franco-marocain.',
        verified: true,
        order: 1,
      },
      {
        id: 'ms-2',
        date: '19 octobre 2026',
        title: 'Audience au Palais Royal de Rabat',
        description:
          'Une délégation de sept membres d’ALLIAGE est reçue au Palais Royal de Rabat par André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI, qui devient président d’honneur du réseau. Dix-huit propositions issues de la société civile y sont présentées.',
        verified: true,
        order: 2,
      },
    ],
    pages: [
      {
        id: 'page-accueil',
        slug: '/',
        title: 'ALLIAGE',
        subtitle:
          'Un réseau indépendant qui rapproche les sociétés marocaine et française, encourage le dialogue et transforme les idées en initiatives concrètes.',
        sections: [
          {
            id: 'hero-eyebrow',
            heading: 'Rabat · Paris / Société civile',
            body: 'Fig. 1 · Palais Royal de Rabat · 19 octobre 2026 — Les membres d’ALLIAGE avec André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI et président d’honneur',
          },
          {
            id: 'vision',
            heading: 'La diplomatie citoyenne par l’action',
            body: 'Né le 28 août 2026 de la volonté de douze fondateurs issus de la culture, du sport, de l’entreprise, de la technologie et du secteur associatif, ALLIAGE prolonge l’amitié historique entre la France et le Maroc au niveau de la société civile.\n\nTotalement indépendant de toute attache partisane, le réseau privilégie la méthode, la réciprocité et la mesure des réalisations concrètes plutôt que les déclarations d’intention.',
          },
          {
            id: 'almanach-spotlight',
            heading: 'L’Almanach — Faire émerger les idées, construire l’avenir.',
            body: 'Tout citoyen, entrepreneur, chercheur ou acteur associatif peut soumettre une proposition concrète destinée à renforcer la relation entre le Maroc et la France. Chaque contribution est examinée avec rigueur par les référents thématiques du réseau avant d’être, le cas échéant, retenue et publiée.',
          },
          {
            id: 'cta-rejoindre',
            heading:
              'Rejoindre ALLIAGE, c’est contribuer à un projet de travail concret.',
            body: 'Intégrer le réseau ne revient pas à s’inscrire à une simple infolettre : c’est mettre votre expertise, votre expérience et votre disponibilité au service d’initiatives utiles entre le Maroc et la France.',
          },
          {
            id: 'newsletter',
            heading: 'Restez connectés à ALLIAGE.',
            body: 'Recevez nos publications éditoriales, les annonces de L’Almanach et le calendrier de nos rencontres institutionnelles entre Rabat et Paris.',
          },
        ],
        seoTitle: 'ALLIAGE — Deux Nations. Une Ambition. | Réseau Maroc–France',
        seoDescription:
          'Portail officiel du réseau franco-marocain ALLIAGE. Projets culturels, sportifs, citoyens, économiques et L’Almanach des propositions citoyennes.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-apropos',
        slug: '/a-propos',
        title: 'À propos d’ALLIAGE',
        subtitle:
          'Un réseau indépendant de diplomatie citoyenne entre le Maroc et la France.',
        sections: [
          {
            id: 'histoire',
            heading: 'Notre histoire',
            body: 'Fondé le 28 août 2026 par douze acteurs engagés des sociétés civiles marocaine et française, ALLIAGE est né de la conviction que l’amitié durable entre deux nations se construit au plus près des personnes, des initiatives concrètes et des territoires.',
          },
          {
            id: 'vision',
            heading: 'Notre vision',
            body: 'Les traités se signent entre États. Les relations durables se tissent entre les personnes. ALLIAGE incarne une diplomatie citoyenne exigeante, complémentaire de l’action diplomatique officielle, fondée sur l’écoute, le travail et la réciprocité.',
          },
          {
            id: 'mission',
            heading: 'Notre mission',
            body: 'Rapprocher les rives française et marocaine à travers des projets opérationnels dans huit domaines clés : culture, sport, jeunesse, emploi, vie associative, citoyenneté, action sociale et santé.',
          },
          {
            id: 'valeurs',
            heading: 'Nos valeurs',
            body: 'Rigueur, respect mutuel, indépendance d’esprit, responsabilité citoyenne et exigence de résultats concrets au service de l’intérêt général.',
          },
          {
            id: 'independance',
            heading: 'Notre indépendance',
            body: 'ALLIAGE est un réseau de la société civile libre de toute attache partisane. Cette indépendance garantit la crédibilité de ses travaux, la sincérité de ses échanges et la pérennité de ses engagements des deux côtés de la Méditerranée.',
          },
          {
            id: 'ambitions',
            heading: 'Nos ambitions',
            body: 'Transformer le dialogue en réalisations tangibles : structurer L’Almanach comme boîte à idées citoyenne de référence, accompagner la mobilité et la transmission vers la jeunesse, et faire émerger des coopérations durables entre institutions, entrepreneurs, créateurs et associations.',
          },
        ],
        seoTitle: 'À propos — ALLIAGE | Deux Nations. Une Ambition.',
        seoDescription:
          'Découvrez l’histoire, la vision, les valeurs et l’indépendance du réseau franco-marocain ALLIAGE fondé en août 2026.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-reseau',
        slug: '/le-reseau',
        title: 'Le Réseau ALLIAGE',
        subtitle:
          'Une gouvernance collective réunissant des profils complémentaires de la société civile entre la France et le Maroc, autour d’une ambition partagée de dialogue et de réalisations concrètes.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Annuaire officiel',
            body: 'Membres fondateurs, actifs et contributeurs engagés des deux rives.',
          },
        ],
        seoTitle: 'Le Réseau — ALLIAGE | Fondateurs et membres',
        seoDescription:
          'Découvrez les membres fondateurs et les contributeurs du réseau franco-marocain ALLIAGE.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-actions',
        slug: '/nos-actions',
        title: 'Nos Actions',
        subtitle:
          'ALLIAGE déploie ses travaux autour des domaines officiels de coopération franco-marocaine. Retrouvez ici nos initiatives vérifiées et nos archives chronologiques.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Impact et réalisations',
            body: 'Initiatives vérifiées et programmes portés par les membres du réseau.',
          },
        ],
        seoTitle: 'Nos Actions — ALLIAGE | Initiatives Maroc–France',
        seoDescription:
          'Découvrez les domaines d’action et les réalisations concrètes d’ALLIAGE entre la France et le Maroc.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-actualites',
        slug: '/actualites',
        title: 'Actualités & Publications',
        subtitle:
          'Communiqués institutionnels, analyses, portraits et temps forts du réseau franco-marocain ALLIAGE.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Plateforme éditoriale',
            body: 'Publications rédigées et validées par la rédaction ALLIAGE.',
          },
        ],
        seoTitle: 'Actualités & Publications — ALLIAGE',
        seoDescription:
          'Communiqués officiels, éditoriaux, portraits et tribunes du réseau franco-marocain ALLIAGE.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-almanach',
        slug: '/almanach',
        title: 'L’Almanach — Faire émerger les idées, construire l’avenir.',
        subtitle:
          'L’Almanach est l’outil de recueil, d’examen et de valorisation des propositions issues de la société civile marocaine et française. Il prolonge le corpus fondateur de dix-huit propositions remis le 19 octobre 2026 au Palais Royal de Rabat.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Boîte à idées citoyenne',
            body: 'Soumettez une proposition concrète pour renforcer la coopération franco-marocaine.',
          },
          {
            id: 'step-1',
            heading: '01 · Dépôt confidentiel',
            body: 'Vous formulez votre idée en précisant son domaine, sa description et son impact attendu. Votre adresse e-mail demeure strictement confidentielle.',
          },
          {
            id: 'step-2',
            heading: '02 · Instruction éditoriale',
            body: 'Les référents d’ALLIAGE vérifient la pertinence, le réalisme opérationnel et l’intérêt bilatéral de chaque contribution reçue.',
          },
          {
            id: 'step-3',
            heading: '03 · Sélection & charte',
            body: 'La soumission d’une proposition ne garantit pas sa publication : seules les contributions conformes à la charte sont retenues.',
          },
          {
            id: 'step-4',
            heading: '04 · Publication publique',
            body: 'Les propositions publiées sont mises en valeur dans L’Almanach avec votre prénom et votre ville si vous y avez consenti.',
          },
        ],
        seoTitle: 'L’Almanach — ALLIAGE | Propositions citoyennes Maroc–France',
        seoDescription:
          'Déposez et consultez les propositions citoyennes destinées à renforcer la coopération entre le Maroc et la France au sein de L’Almanach d’ALLIAGE.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-evenements',
        slug: '/evenements',
        title: 'Événements',
        subtitle:
          'Conférences, rencontres institutionnelles et temps forts culturels d’ALLIAGE en France et au Maroc.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Agenda & archives',
            body: 'Calendrier officiel et comptes rendus de rencontres.',
          },
        ],
        seoTitle: 'Événements — ALLIAGE | Rencontres et conférences',
        seoDescription:
          'Calendrier des rencontres institutionnelles, conférences et activités culturelles du réseau ALLIAGE.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-presse',
        slug: '/espace-presse',
        title: 'Espace presse',
        subtitle:
          'Retrouvez les communiqués officiels d’ALLIAGE, les éléments de présentation institutionnelle ainsi que les ressources graphiques et photographiques approuvées pour la presse.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Médias & relations presse',
            body: 'Règles d’utilisation du logo et des communiqués officiels.',
          },
          {
            id: 'charte-usage',
            heading: 'Utilisation approuvée',
            body: 'L’emblème triangulaire tricolore et le logotype ALLIAGE doivent être reproduits sans altération des proportions ni des teintes officielles (#058F37, #E10407, #074FA9). Utilisation réservée aux articles de presse, programmes officiels et publications institutionnelles.',
          },
        ],
        seoTitle: 'Espace presse — ALLIAGE | Communiqués et kit média',
        seoDescription:
          'Communiqués officiels, contact presse, logo officiel, charte graphique et présentation institutionnelle du réseau ALLIAGE.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-rejoindre',
        slug: '/rejoindre',
        title: 'Rejoindre ALLIAGE',
        subtitle:
          'Participer à ALLIAGE signifie s’impliquer dans un réseau actif de travail et de coopération entre le Maroc et la France. L’examen de chaque candidature est individuel.',
        sections: [
          {
            id: 'pourquoi',
            heading: 'Pourquoi rejoindre ALLIAGE ?',
            body: 'ALLIAGE n’est pas une simple liste de diffusion ni un cercle mondain. Rejoindre le réseau, c’est s’engager dans un espace de travail collaboratif qui transforme les idées et les compétences en projets concrets entre la France et le Maroc.',
          },
          {
            id: 'qui',
            heading: 'Qui peut candidater ?',
            body: 'Tout acteur de la société civile, entrepreneur, chercheur, artiste, responsable associatif, professionnel de santé, éducateur ou citoyen engagé portant une expertise ou une initiative utile à la coopération franco-marocaine.',
          },
          {
            id: 'selection',
            heading: 'Processus d’examen des candidatures',
            body: 'Chaque candidature est étudiée individuellement par les membres référents selon la pertinence de la contribution envisagée, la disponibilité et l’adhésion à la charte d’indépendance du réseau. Aucune adhésion n’est automatique.',
          },
        ],
        seoTitle: 'Rejoindre ALLIAGE — Candidature au réseau franco-marocain',
        seoDescription:
          'Déposez votre candidature pour contribuer aux travaux et initiatives du réseau franco-marocain ALLIAGE.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-contact',
        slug: '/contact',
        title: 'Contact',
        subtitle:
          'Pour toute question institutionnelle, proposition de partenariat ou demande média, écrivez directement à l’équipe d’ALLIAGE.',
        sections: [
          {
            id: 'eyebrow',
            heading: 'Échanges directs',
            body: 'Secrétariat et relations presse du réseau ALLIAGE.',
          },
        ],
        seoTitle: 'Contact — ALLIAGE',
        seoDescription:
          'Contactez le réseau ALLIAGE : coordonnées officielles, espace presse et formulaire de message direct.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-mentions',
        slug: '/mentions-legales',
        title: 'Mentions légales',
        subtitle: 'Informations réglementaires relatives au portail alliage.net.',
        sections: [
          {
            id: 'propriete',
            heading: 'Propriété intellectuelle',
            body: 'Les textes, communiqués, photographies officielles et éléments de la marque ALLIAGE sont protégés par les dispositions applicables en matière de propriété intellectuelle en France et au Maroc. Toute reproduction non autorisée est interdite, à l’exception des ressources mises à disposition dans l’Espace presse pour un usage éditorial.',
          },
        ],
        seoTitle: 'Mentions légales — ALLIAGE',
        seoDescription: 'Mentions légales du portail institutionnel alliage.net.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-confidentialite',
        slug: '/politique-de-confidentialite',
        title: 'Politique de confidentialité (RGPD & Loi 09-08)',
        subtitle:
          'Engagements d’ALLIAGE relatifs à la protection des données personnelles.',
        sections: [
          {
            id: 'cadre',
            heading: 'Cadre juridique applicable',
            body: 'ALLIAGE traite les données personnelles recueillies sur son portail dans le respect du Règlement Général sur la Protection des Données (RGPD — UE 2016/679) et de la loi marocaine n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel.',
          },
          {
            id: 'finalites',
            heading: 'Finalités par formulaire',
            body: 'Formulaire de contact : réponse aux sollicitations institutionnelles ou demandes d’information.\nCandidatures (« Rejoindre ALLIAGE ») : instruction confidentielle des candidatures par le comité d’examen du réseau.\nPropositions (« L’Almanach ») : examen éditorial et suivi. Votre adresse e-mail reste strictement confidentielle et n’est jamais publiée.\nLettre d’information : envoi des actualités éditoriales et annonces d’ALLIAGE sur la base de votre consentement révocable à tout moment.',
          },
        ],
        seoTitle:
          'Politique de confidentialité (RGPD & Loi 09-08) — ALLIAGE',
        seoDescription:
          'Politique de confidentialité et protection des données personnelles du portail alliage.net.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
      {
        id: 'page-cookies',
        slug: '/politique-de-cookies',
        title: 'Politique de gestion des cookies',
        subtitle:
          'Informations relatives aux traceurs utilisés sur le portail alliage.net.',
        sections: [
          {
            id: 'necessaires',
            heading: 'Traceurs strictement nécessaires',
            body: 'Ces cookies garantissent la sécurité du site, l’authentification des administrateurs et la mémorisation de vos préférences de confidentialité. Ils sont dispensés de consentement préalable.',
          },
          {
            id: 'non-essentiels',
            heading: 'Traceurs non essentiels soumis à consentement',
            body: 'Aucun outil de mesure d’audience ou traceur non essentiel n’est chargé avant votre acceptation explicite via le gestionnaire de consentement.',
          },
        ],
        seoTitle: 'Politique de gestion des cookies — ALLIAGE',
        seoDescription:
          'Politique de gestion des cookies et traceurs du portail alliage.net.',
        updatedAt: '2026-10-20T09:00:00Z',
      },
    ],
    categories: [
      {
        id: 'cat-1',
        name: 'Actualité',
        slug: 'actualite',
        description: 'Temps forts et activités récentes du réseau ALLIAGE.',
      },
      {
        id: 'cat-2',
        name: 'Communiqué',
        slug: 'communique',
        description: 'Prises de position et annonces officielles d’ALLIAGE.',
      },
      {
        id: 'cat-3',
        name: 'Tribune',
        slug: 'tribune',
        description: 'Analyses et contributions d’opinion sur la relation franco-marocaine.',
      },
      {
        id: 'cat-4',
        name: 'Édito',
        slug: 'edito',
        description: 'Orientations éditoriales du comité fondateur.',
      },
      {
        id: 'cat-5',
        name: 'Portrait',
        slug: 'portrait',
        description: 'Parcours d’acteurs engagés entre le Maroc et la France.',
      },
      {
        id: 'cat-6',
        name: 'Revue de presse',
        slug: 'revue-de-presse',
        description: 'Échos médiatiques et couvertures de presse consacrées à ALLIAGE.',
      },
    ],
    authors: [
      {
        id: 'auth-1',
        name: 'La rédaction ALLIAGE',
        role: 'Comité éditorial',
        bio: 'Cellule éditoriale du réseau ALLIAGE chargée de la publication des communiqués officiels, comptes rendus d’actions et synthèses de L’Almanach.',
      },
      {
        id: 'auth-2',
        name: 'Mehdi Heurteloup',
        role: 'Membre fondateur · Directeur de la publication',
        bio: 'Entrepreneur, expert médias et membre fondateur d’ALLIAGE.',
      },
      {
        id: 'auth-3',
        name: 'Hamid Lafredi',
        role: 'Membre fondateur · Président',
        bio: 'Architecte solutions Data & IA, membre fondateur et président d’ALLIAGE.',
      },
    ],
    articles: [
      {
        id: 'art-1',
        slug: 'audience-palais-royal-rabat-andre-azoulay',
        title:
          'Audience au Palais Royal de Rabat : André Azoulay devient président d’honneur d’ALLIAGE',
        category: 'Communiqué',
        excerpt:
          'Le 19 octobre 2026, une délégation de sept membres du réseau ALLIAGE a été reçue au Palais Royal de Rabat par André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI.',
        content: `## Une reconnaissance de la diplomatie citoyenne\n\nLe lundi 19 octobre 2026, une délégation composée de sept membres du réseau ALLIAGE a été accueillie au Palais Royal de Rabat par Monsieur André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI. À l’issue de cet échange approfondi, André Azoulay a accepté de devenir le président d’honneur du réseau.\n\n## Présentation de dix-huit propositions concrètes\n\nAu cours de l’audience, la délégation a exposé la genèse d’ALLIAGE, sa méthode de travail indépendante et ses huit domaines d’action. Dix-huit propositions issues de la société civile franco-marocaine ont été présentées, couvrant notamment la jeunesse, l’apprentissage, la culture, le sport, l’entrepreneuriat et le dialogue citoyen.\n\n### Une démarche complémentaire des liens institutionnels\n\nFidèle à son principe fondateur — « Les traités se signent entre États. Les relations durables se tissent entre les personnes. » — ALLIAGE inscrit cette étape dans une dynamique d’action pragmatique, au service de coopérations tangibles entre la France et le Maroc.\n\n## Suites et mise en œuvre\n\nLes travaux engagés se poursuivent à travers L’Almanach, l’espace ouvert aux contributions citoyennes, et par la structuration de groupes de travail thématiques entre les deux rives.`,
        imageUrl: IMG_AUDIENCE_AZOULAY,
        imageAlt:
          'Délégation du réseau ALLIAGE reçue par André Azoulay au Palais Royal de Rabat',
        imageCaption:
          'Audience de la délégation ALLIAGE avec André Azoulay au Palais Royal de Rabat — © ALLIAGE',
        authorId: 'auth-1',
        status: 'published',
        publishedAt: '2026-10-20T10:00:00Z',
        featured: true,
        sources: [
          'Communiqué officiel ALLIAGE (octobre 2026)',
          'Couverture presse nationale et franco-marocaine (octobre 2026)',
        ],
        seoTitle:
          'Audience au Palais Royal de Rabat : André Azoulay président d’honneur d’ALLIAGE',
        seoDescription:
          'Retour sur la réception d’une délégation d’ALLIAGE au Palais Royal de Rabat le 19 octobre 2026 et la présentation de 18 propositions citoyennes.',
      },
      {
        id: 'art-2',
        slug: 'lancement-almanach-alliage-boite-a-idees-citoyenne',
        title:
          'L’Almanach : faire émerger les idées de la société civile franco-marocaine',
        category: 'Édito',
        excerpt:
          'Avec L’Almanach, ALLIAGE met à disposition des citoyens des deux rives un espace structuré pour formuler, examiner et transformer des propositions concrètes.',
        content: `## Passer du constat à la proposition structurée\n\nNombreux sont les citoyens, entrepreneurs, artistes et acteurs associatifs qui identifient chaque jour des leviers d’amélioration dans les échanges entre le Maroc et la France. L’Almanach a été conçu pour recueillir ces idées avec méthode.\n\n## Comment fonctionne l’examen des contributions\n\nChaque proposition déposée suit un cycle transparent : réception, instruction par les référents du domaine concerné, sélection des initiatives présentant un impact réaliste et publication des projets retenus dans le respect absolu de la confidentialité des contributeurs.\n\n## Huit domaines pour agir\n\nCulture, sport, jeunesse, emploi, associatif, citoyenneté, social et santé forment le socle de cette démarche collective.`,
        imageUrl: IMG_ALMANACH,
        imageAlt:
          'Carnet éditorial ouvert symbolisant L’Almanach du réseau ALLIAGE',
        authorId: 'auth-2',
        status: 'published',
        publishedAt: '2026-09-18T09:00:00Z',
        featured: false,
        sources: ['Charte éditoriale de L’Almanach — alliage.net'],
        seoTitle: 'L’Almanach ALLIAGE — Propositions citoyennes Maroc–France',
        seoDescription:
          'Découvrez le fonctionnement de L’Almanach d’ALLIAGE et déposez une proposition concrète pour la coopération franco-marocaine.',
      },
      {
        id: 'art-3',
        slug: 'naissance-alliage-deux-nations-une-ambition',
        title:
          'Naissance d’ALLIAGE : douze fondateurs réunis autour d’une ambition commune',
        category: 'Actualité',
        excerpt:
          'Fondé le 28 août 2026, le réseau ALLIAGE rassemble des profils complémentaires issus de la culture, du sport, de l’entreprise, de la technologie et de l’action publique.',
        content: `## Une initiative indépendante née en août 2026\n\nLe 28 août 2026, douze membres fondateurs ont lancé ALLIAGE afin de doter la société civile franco-marocaine d’un outil de dialogue, de réflexion et d’action opérationnelle.\n\n## Des compétences plurielles au service du lien humain\n\nQu’ils évoluent dans les médias, l’architecture logicielle, le design, la géopolitique, le sport, la finance ou le secteur associatif, les fondateurs partagent la volonté d’inscrire la relation bilatérale dans la durée, par la transmission et l’exemplarité des projets menés.`,
        imageUrl: IMG_FORUM_MED,
        imageAlt:
          'Rencontre et mobilisation des acteurs franco-marocains du réseau ALLIAGE',
        imageCaption:
          'Membres et partenaires d’ALLIAGE lors des rencontres euro-méditerranéennes — © ALLIAGE',
        authorId: 'auth-3',
        status: 'published',
        publishedAt: '2026-08-29T12:00:00Z',
        featured: false,
        sources: ['Présentation institutionnelle ALLIAGE — alliage.net'],
        seoTitle: 'Naissance d’ALLIAGE — Réseau franco-marocain indépendant',
        seoDescription:
          'Présentation de la création du réseau ALLIAGE le 28 août 2026 et de ses douze membres fondateurs.',
      },
    ],
    members: [
      {
        id: 'mem-1',
        slug: 'hamid-lafredi',
        fullName: 'Hamid Lafredi',
        category: 'Fondateur',
        title: 'Architecte solutions Data & IA',
        shortBio:
          'Membre fondateur et président d’ALLIAGE, spécialiste des architectures Data et intelligence artificielle.',
        fullBio:
          'Architecte solutions Data & IA, Hamid Lafredi est membre fondateur et président du réseau ALLIAGE. Il pilote les orientations stratégiques du réseau et accompagne les coopérations numériques et entrepreneuriales entre la France et le Maroc.',
        expertise: ['Data & IA', 'Architecture systèmes', 'Gouvernance réseau'],
        domainId: 'emploi',
        roleInAlliage: 'Fondateur · Président',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/hamid-lafredi.jpg',
        verified: true,
      },
      {
        id: 'mem-2',
        slug: 'mehdi-heurteloup',
        fullName: 'Mehdi Heurteloup',
        category: 'Fondateur',
        title: 'Entrepreneur et expert médias',
        shortBio:
          'Membre fondateur d’ALLIAGE et directeur de la publication du portail alliage.net.',
        fullBio:
          'Entrepreneur et expert médias, Mehdi Heurteloup compte parmi les douze membres fondateurs d’ALLIAGE et assure la direction de la publication d’alliage.net.',
        expertise: ['Médias', 'Entrepreneuriat', 'Communication institutionnelle'],
        domainId: 'citoyennete',
        roleInAlliage: 'Fondateur · Directeur de la publication',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/mehdi-heurteloup.jpg',
        verified: true,
      },
      {
        id: 'mem-3',
        slug: 'ahmed-ghayat',
        fullName: 'Ahmed Ghayat',
        category: 'Fondateur',
        title: 'Acteur culturel et associatif, auteur',
        shortBio:
          'Membre fondateur d’ALLIAGE, engagé de longue date dans le dialogue culturel, la citoyenneté et le monde associatif.',
        fullBio:
          'Acteur culturel et associatif et auteur reconnu pour son engagement civique des deux côtés de la Méditerranée, Ahmed Ghayat fait partie des douze membres fondateurs d’ALLIAGE.',
        expertise: ['Culture', 'Action associative', 'Dialogue interculturel'],
        domainId: 'associatif',
        roleInAlliage: 'Membre fondateur',
        city: 'Casablanca / Paris',
        photoUrl: '/assets/alliage/ahmed-ghayat.jpg',
        verified: true,
      },
      {
        id: 'mem-4',
        slug: 'omar-walali-loudyi',
        fullName: 'Omar Walali Loudyi',
        category: 'Fondateur',
        title: 'Consultant en stratégie, transport et secteur public',
        shortBio:
          'Membre fondateur d’ALLIAGE, intervenant sur les enjeux de stratégie, de mobilité et de politiques publiques.',
        fullBio:
          'Consultant en stratégie, transport et secteur public, Omar Walali Loudyi fait partie des douze membres fondateurs d’ALLIAGE.',
        expertise: ['Stratégie', 'Transport & mobilité', 'Secteur public'],
        domainId: 'emploi',
        roleInAlliage: 'Membre fondateur',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/omar-walali-loudyi.jpg',
        verified: true,
      },
      {
        id: 'mem-5',
        slug: 'mouhcine-talbi',
        fullName: 'Mouhcine Talbi',
        category: 'Fondateur',
        title: 'Expert technique senior et architecte logiciel',
        shortBio:
          'Membre fondateur d’ALLIAGE, expert en ingénierie logicielle et plateformes numériques.',
        fullBio:
          'Expert technique senior et architecte logiciel, Mouhcine Talbi compte parmi les douze membres fondateurs d’ALLIAGE.',
        expertise: ['Architecture logicielle', 'Systèmes numériques', 'Innovation'],
        domainId: 'jeunesse',
        roleInAlliage: 'Membre fondateur',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/mouhcine-talbi.jpg',
        verified: true,
      },
      {
        id: 'mem-6',
        slug: 'morad-fadil',
        fullName: 'Morad Fadil',
        category: 'Fondateur',
        title: 'Directeur adjoint d’établissement sportif',
        shortBio:
          'Membre fondateur d’ALLIAGE, engagé dans l’encadrement sportif et les dynamiques associatives de la diaspora.',
        fullBio:
          'Directeur adjoint d’établissement sportif et acteur associatif, Morad Fadil est l’un des douze membres fondateurs d’ALLIAGE.',
        expertise: ['Gestion sportive', 'Sport amateur', 'Vie associative'],
        domainId: 'sport',
        roleInAlliage: 'Membre fondateur',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/morad-fadil.jpg',
        verified: true,
      },
      {
        id: 'mem-7',
        slug: 'majid-eddaikhane',
        fullName: 'Majid Eddaikhane',
        category: 'Fondateur',
        title: 'Entrepreneur, auteur et comédien',
        shortBio:
          'Membre fondateur d’ALLIAGE, conjuguant entrepreneuriat, écriture et création scénique.',
        fullBio:
          'Entrepreneur, auteur et comédien, Majid Eddaikhane figure parmi les douze membres fondateurs d’ALLIAGE.',
        expertise: ['Création artistique', 'Scène & écriture', 'Entrepreneuriat'],
        domainId: 'culture',
        roleInAlliage: 'Membre fondateur',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/majid-eddaikhane.jpg',
        verified: true,
      },
      {
        id: 'mem-8',
        slug: 'ismail-badidi',
        fullName: 'Ismail Badidi',
        category: 'Fondateur',
        title: 'Artiste et designer',
        shortBio:
          'Membre fondateur d’ALLIAGE, contribuant par son regard créatif et sa pratique du design.',
        fullBio:
          'Artiste et designer, Ismail Badidi est l’un des douze membres fondateurs d’ALLIAGE.',
        expertise: ['Design', 'Arts visuels', 'Direction artistique'],
        domainId: 'culture',
        roleInAlliage: 'Membre fondateur',
        city: 'Maroc / France',
        photoUrl: '/assets/alliage/ismail-badidi.jpg',
        verified: true,
      },
      {
        id: 'mem-9',
        slug: 'houriya-hadi',
        fullName: 'Houriya Hadi',
        category: 'Fondateur',
        title: 'Analyste en géopolitique et prospective',
        shortBio:
          'Membre fondatrice d’ALLIAGE, spécialiste de l’analyse géopolitique et des études prospectives.',
        fullBio:
          'Analyste en géopolitique et prospective, Houriya Hadi compte parmi les douze membres fondateurs d’ALLIAGE.',
        expertise: ['Géopolitique', 'Prospective', 'Relations internationales'],
        domainId: 'citoyennete',
        roleInAlliage: 'Membre fondatrice',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/houriya-hadi.jpg',
        verified: true,
      },
      {
        id: 'mem-10',
        slug: 'fady-ait-yazza',
        fullName: 'Fady Ait Yazza',
        category: 'Fondateur',
        title: 'Médiateur et formateur en insertion professionnelle',
        shortBio:
          'Membre fondateur d’ALLIAGE, spécialisé dans la médiation, la communication et l’insertion professionnelle.',
        fullBio:
          'Médiateur, communicant et formateur en insertion professionnelle, Fady Ait Yazza fait partie des douze membres fondateurs d’ALLIAGE.',
        expertise: ['Insertion professionnelle', 'Médiation', 'Formation'],
        domainId: 'social',
        roleInAlliage: 'Membre fondateur',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/fady-ait-yazza.jpg',
        verified: true,
      },
      {
        id: 'mem-11',
        slug: 'dan-elfassi',
        fullName: 'Dan Elfassi',
        category: 'Fondateur',
        title: 'Gestionnaire d’investissements financiers',
        shortBio:
          'Membre fondateur d’ALLIAGE, actif dans la gestion d’investissements et l’accompagnement économique.',
        fullBio:
          'Gestionnaire d’investissements financiers, Dan Elfassi compte parmi les douze membres fondateurs d’ALLIAGE.',
        expertise: ['Investissement', 'Finance', 'Coopération économique'],
        domainId: 'emploi',
        roleInAlliage: 'Membre fondateur',
        city: 'France / Maroc',
        photoUrl: '/assets/alliage/dan-elfassi.jpg',
        verified: true,
      },
      {
        id: 'mem-12',
        slug: 'assad-mohamed',
        fullName: 'Assad Mohamed',
        category: 'Fondateur',
        title: 'Délégué territorial et départemental',
        shortBio:
          'Membre fondateur d’ALLIAGE, ancré dans l’action territoriale et le dialogue de proximité.',
        fullBio:
          'Délégué territorial et départemental, Assad Mohamed fait partie des douze membres fondateurs d’ALLIAGE.',
        expertise: ['Action territoriale', 'Vie locale', 'Engagement citoyen'],
        domainId: 'citoyennete',
        roleInAlliage: 'Membre fondateur',
        city: 'France',
        photoUrl: '/assets/alliage/assad-mohamed.jpg',
        verified: true,
      },
    ],
    actions: [
      {
        id: 'act-1',
        slug: 'audience-palais-royal-rabat-18-propositions',
        title:
          'Audience institutionnelle au Palais Royal de Rabat et remise de 18 propositions',
        domainId: 'citoyennete',
        date: '19 octobre 2026',
        location: 'Palais Royal de Rabat, Maroc',
        summary:
          'Présentation officielle du réseau ALLIAGE à André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI, et remise d’un premier corpus de 18 propositions citoyennes.',
        description:
          'Le 19 octobre 2026, une délégation de sept membres d’ALLIAGE a présenté au Palais Royal de Rabat la vision du réseau et dix-huit propositions concrètes élaborées avec des acteurs de la société civile des deux rives. Cette rencontre a scellé l’engagement d’André Azoulay en qualité de président d’honneur d’ALLIAGE.',
        objectives: [
          'Inscrire la diplomatie citoyenne en complémentarité des relations entre États',
          'Présenter dix-huit propositions opérationnelles issues du terrain',
          'Structurer un cadre d’échange durable entre Rabat et Paris',
        ],
        participants: [
          'Délégation de sept membres fondateurs d’ALLIAGE',
          'André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI',
        ],
        outcomes:
          'Désignation d’André Azoulay comme président d’honneur d’ALLIAGE et ouverture du chantier d’instruction des 18 propositions via L’Almanach.',
        imageUrl: IMG_AUDIENCE_AZOULAY,
        imageAlt: 'Délégation ALLIAGE reçue par André Azoulay au Palais Royal de Rabat',
        relatedArticleSlugs: ['audience-palais-royal-rabat-andre-azoulay'],
        verified: true,
      },
      {
        id: 'act-2',
        slug: 'almanach-citoyen-franco-marocain',
        title: 'Déploiement de L’Almanach : laboratoire d’idées franco-marocain',
        domainId: 'jeunesse',
        date: 'Depuis septembre 2026',
        location: 'Maroc & France (plateforme alliage.net)',
        summary:
          'Collecte, examen rigoureux et valorisation de propositions concrètes issues des citoyens des deux rives.',
        description:
          'L’Almanach permet à tout citoyen ou acteur de terrain de soumettre une initiative structurée dans l’un des huit domaines d’ALLIAGE. Chaque contribution est analysée par les référents du réseau avant éventuelle publication ou accompagnement.',
        objectives: [
          'Donner la parole aux porteurs d’idées de la société civile',
          'Évaluer la faisabilité et l’impact bilatéral des initiatives',
          'Publier les propositions retenues en toute transparence',
        ],
        participants: ['Comité éditorial et membres fondateurs d’ALLIAGE'],
        outcomes:
          'Dispositif permanent de collecte et d’examen ouvert sur alliage.net.',
        imageUrl: IMG_ALMANACH,
        imageAlt: 'L’Almanach ouvert sur une table d’étude',
        relatedArticleSlugs: ['lancement-almanach-alliage-boite-a-idees-citoyenne'],
        verified: true,
      },
      {
        id: 'act-3',
        slug: 'passerelles-culture-jeunesse-creation',
        title: 'Passerelles culturelles, jeunesse et transmission des compétences',
        domainId: 'culture',
        date: '2026 — En cours',
        location: 'Paris, Lyon, Casablanca, Rabat',
        summary:
          'Structuration de synergies autour de la création artistique, du sport, de l’apprentissage et de l’accompagnement des talents.',
        description:
          'À travers ses commissions thématiques, ALLIAGE rapproche créateurs, établissements culturels, clubs sportifs et structures d’insertion pour encourager les résidences croisées, le mentorat et la mobilité des jeunes professionnels.',
        objectives: [
          'Favoriser les échanges d’artistes, d’éducateurs et de formateurs',
          'Valoriser le sport amateur et l’apprentissage comme vecteurs de lien social',
          'Relier les réseaux professionnels entre le Maroc et la France',
        ],
        participants: ['Membres fondateurs et contributeurs thématiques d’ALLIAGE'],
        outcomes:
          'Déploiement progressif d’initiatives culturelles, sportives et de mentorat portées par les membres référents d’ALLIAGE entre la France et le Maroc.',
        imageUrl: IMG_FORUM_MED,
        imageAlt: 'Membres d’ALLIAGE réunis lors du Forum Euro-Méditerranéen',
        relatedArticleSlugs: ['naissance-alliage-deux-nations-une-ambition'],
        verified: true,
      },
    ],
    proposals: [
      {
        id: 'prop-verified-1',
        slug: 'corpus-18-propositions-societe-civile-octobre-2026',
        title:
          'Cadre des dix-huit propositions issues de la société civile franco-marocaine',
        category: 'Citoyenneté',
        firstName: 'Collectif ALLIAGE',
        city: 'Rabat / Paris',
        email: 'contact@alliage.net',
        consentPublicIdentity: true,
        consentPrivacy: true,
        description:
          'Synthèse de l’initiative collective présentée le 19 octobre 2026 au Palais Royal de Rabat : dix-huit pistes d’action concrètes articulées autour de la jeunesse, de l’apprentissage, de la culture, du sport, de l’entrepreneuriat, de la santé et du dialogue citoyen.',
        expectedImpact:
          'Renforcer la coopération opérationnelle entre acteurs non étatiques marocains et français et ouvrir un espace de contributions citoyennes continues via L’Almanach.',
        objectives: [
          'Relier les talents et l’apprentissage entre les deux rives',
          'Soutenir les échanges culturels, sportifs et hospitaliers',
          'Pérenniser un dialogue civique fondé sur des projets vérifiables',
        ],
        status: 'Publiée',
        createdAt: '2026-10-19T14:00:00Z',
        publishedAt: '2026-10-20T10:00:00Z',
      },
    ],
    events: [
      {
        id: 'evt-3',
        slug: 'atelier-almanach-priorites-citoyennes-2027',
        title: 'Atelier de travail L’Almanach : priorités citoyennes 2027',
        type: 'Conférence',
        date: '2026-12-12',
        displayDate: '12 décembre 2026',
        location: 'Paris & Rabat (format hybride)',
        description:
          'Session de travail ouverte aux membres et contributeurs pour instruire les nouvelles propositions citoyennes déposées dans L’Almanach en vue du programme 2027.',
        imageUrl: IMG_ALMANACH,
        imageAlt: 'Table de travail de L’Almanach d’ALLIAGE',
        isPast: false,
        verified: true,
      },
      {
        id: 'evt-1',
        slug: 'audience-palais-royal-rabat-octobre-2026',
        title: 'Audience au Palais Royal de Rabat',
        type: 'Participation institutionnelle',
        date: '2026-10-19',
        displayDate: '19 octobre 2026',
        location: 'Palais Royal de Rabat, Maroc',
        description:
          'Réception d’une délégation de sept membres du réseau ALLIAGE par André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI, devenu président d’honneur du réseau.',
        imageUrl: IMG_AUDIENCE_AZOULAY,
        imageAlt: 'Délégation ALLIAGE reçue au Palais Royal de Rabat par André Azoulay',
        report:
          'Présentation officielle du réseau ALLIAGE et remise de 18 propositions concrètes issues de la société civile franco-marocaine.',
        isPast: true,
        verified: true,
      },
      {
        id: 'evt-2',
        slug: 'fondation-reseau-alliage-aout-2026',
        title: 'Lancement fondateur du réseau ALLIAGE',
        type: 'Rencontre',
        date: '2026-08-28',
        displayDate: '28 août 2026',
        location: 'Maroc & France',
        description:
          'Constitution du comité des douze membres fondateurs et adoption de la devise « Deux Nations. Une Ambition. ».',
        imageUrl: IMG_RENCONTRE_ALLIAGE,
        imageAlt: 'Membres et partenaires d’ALLIAGE réunis lors d’une rencontre de travail',
        report:
          'Validation des huit domaines d’action et mise en place du portail alliage.net.',
        isPast: true,
        verified: true,
      },
    ],
    pressReleases: [
      {
        id: 'pr-1',
        title:
          'Communiqué officiel — Réception d’ALLIAGE au Palais Royal de Rabat par André Azoulay',
        date: '20 octobre 2026',
        category: 'Communiqué officiel',
        summary:
          'Le réseau franco-marocain ALLIAGE a été reçu le 19 octobre 2026 au Palais Royal de Rabat par André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI, qui en devient président d’honneur.',
        content:
          'Le 19 octobre 2026, une délégation de sept membres du réseau ALLIAGE a été reçue au Palais Royal de Rabat par M. André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI. À cette occasion, la délégation a présenté les ambitions du réseau ainsi que dix-huit propositions concrètes portées par la société civile pour consolider l’amitié franco-marocaine. M. André Azoulay a accepté d’être président d’honneur d’ALLIAGE.',
      },
      {
        id: 'pr-2',
        title:
          'Présentation institutionnelle — Lancement d’ALLIAGE : « Deux Nations. Une Ambition. »',
        date: '28 août 2026',
        category: 'Annonce institutionnelle',
        summary:
          'Douze personnalités de la société civile franco-marocaine annoncent la création d’ALLIAGE, réseau indépendant dédié aux coopérations concrètes entre la France et le Maroc.',
        content:
          'Fondé le 28 août 2026, ALLIAGE réunit des acteurs issus de la culture, du sport, de l’entrepreneuriat, du secteur associatif, des médias et du dialogue citoyen. Fidèle à sa conviction que les relations durables se tissent entre les personnes, le réseau déploie ses travaux autour de huit domaines d’action et de L’Almanach citoyen.',
      },
    ],
    applications: [],
    contacts: [],
    subscribers: [],
    media: [
      {
        id: 'med-off-1',
        title: 'ALLIAGE — Audience au Palais Royal avec André Azoulay',
        url: IMG_AUDIENCE_AZOULAY,
        alt: 'Délégation d’ALLIAGE reçue au Palais Royal de Rabat par André Azoulay',
        type: 'image',
        uploadedAt: '2026-10-20T10:00:00Z',
      },
      {
        id: 'med-off-2',
        title: 'ALLIAGE — Forum Euro-Méditerranéen des Jeunes Leaders',
        url: IMG_FORUM_MED,
        alt: 'Participation d’ALLIAGE au Forum Euro-Méditerranéen des Jeunes Leaders',
        type: 'image',
        uploadedAt: '2026-10-12T10:00:00Z',
      },
      {
        id: 'med-off-3',
        title: 'ALLIAGE — Rencontre de terrain et ateliers citoyens',
        url: IMG_RENCONTRE_ALLIAGE,
        alt: 'Membres et intervenants d’ALLIAGE lors d’une rencontre de travail',
        type: 'image',
        uploadedAt: '2026-09-10T20:06:00Z',
      },
      {
        id: 'med-off-4',
        title: 'ALLIAGE — Mehdi Alaoui rejoint le réseau',
        url: IMG_MEHDI_ALAOUI,
        alt: 'Mehdi Alaoui aux côtés des initiatives du réseau ALLIAGE',
        type: 'image',
        uploadedAt: '2026-09-15T10:00:00Z',
      },
      {
        id: 'med-off-5',
        title: 'Coopération Maroc–France — Sommet bilatéral',
        url: IMG_ROI_MACRON,
        alt: 'Sa Majesté le Roi Mohammed VI et le Président Emmanuel Macron',
        type: 'image',
        uploadedAt: '2026-09-05T10:00:00Z',
      },
      {
        id: 'med-off-6',
        title: 'Diplomatie Maroc–France — Jean-Noël Barrot et Nasser Bourita',
        url: IMG_BARROT_BOURITA,
        alt: 'Jean-Noël Barrot et Nasser Bourita lors d’un entretien bilatéral',
        type: 'image',
        uploadedAt: '2026-09-06T10:00:00Z',
      },
      {
        id: 'med-off-7',
        title: 'Sport & Fraternité — Abdelatif Benazzi',
        url: IMG_BENAZZI,
        alt: 'Abdelatif Benazzi, figure du rugby franco-marocain',
        type: 'image',
        uploadedAt: '2026-09-08T10:00:00Z',
      },
      {
        id: 'med-off-8',
        title: 'Culture & Jeunesse — ElGrandeToto',
        url: IMG_EL_GRANDE_TOTO,
        alt: 'Scène culturelle et création contemporaine entre le Maroc et la France',
        type: 'image',
        uploadedAt: '2026-09-09T10:00:00Z',
      },
      {
        id: 'med-off-9',
        title: 'Sport & Jeunesse — Ferveur populaire',
        url: IMG_SUPPORTERS,
        alt: 'Supporters et passion sportive entre les deux rives',
        type: 'image',
        uploadedAt: '2026-09-11T10:00:00Z',
      },
      {
        id: 'med-1',
        title: 'Hero — Dialogue architectural Paris-Rabat',
        url: IMG_HERO,
        alt: 'Colonnades en pierre et architecture contemporaine symbolisant le dialogue Maroc–France',
        type: 'image',
        uploadedAt: '2026-08-28T10:00:00Z',
      },
      {
        id: 'med-2',
        title: 'Diplomatie citoyenne — Salon institutionnel',
        url: IMG_RABAT,
        alt: 'Salon de réunion institutionnel en lumière naturelle',
        type: 'image',
        uploadedAt: '2026-10-20T10:00:00Z',
      },
      {
        id: 'med-3',
        title: 'Culture et arts — Galerie méditerranéenne',
        url: IMG_CULTURE,
        alt: 'Exposition photographique dans une galerie contemporaine',
        type: 'image',
        uploadedAt: '2026-09-10T10:00:00Z',
      },
      {
        id: 'med-4',
        title: 'Jeunesse et entrepreneuriat — Table ronde',
        url: IMG_JEUNESSE,
        alt: 'Jeunes professionnels et membres réunis autour d’une table de travail',
        type: 'image',
        uploadedAt: '2026-09-12T10:00:00Z',
      },
      {
        id: 'med-5',
        title: 'L’Almanach — Bureau éditorial',
        url: IMG_ALMANACH,
        alt: 'Ouvrage ouvert sur une table en pierre claire',
        type: 'image',
        uploadedAt: '2026-09-18T10:00:00Z',
      },
    ],
    users: [
      {
        id: 'usr-1',
        name: 'Mehdi Heurteloup',
        email: 'superadmin@alliage.net',
        role: 'Super administrateur',
        active: true,
        passwordHash: hashPassword(defaultDemoPass),
      },
      {
        id: 'usr-2',
        name: 'Hamid Lafredi',
        email: 'admin@alliage.net',
        role: 'Administrateur',
        active: true,
        passwordHash: hashPassword(defaultDemoPass),
      },
      {
        id: 'usr-3',
        name: 'Équipe Éditoriale',
        email: 'editeur@alliage.net',
        role: 'Éditeur',
        active: true,
        passwordHash: hashPassword(defaultDemoPass),
      },
      {
        id: 'usr-4',
        name: 'Contributeur Thématique',
        email: 'contributeur@alliage.net',
        role: 'Contributeur',
        active: true,
        assignedArticleIds: ['art-2'],
        passwordHash: hashPassword(defaultDemoPass),
      },
    ],
  };
}
