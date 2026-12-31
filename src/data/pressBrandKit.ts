import type { DomainItem, Member, SiteSettings } from '../shared/types';

export const CHARTE_GRAPHIQUE_HTML_URL =
  '/charte-graphique/alliage-charte-graphique-2026.html';

export const CHARTE_GRAPHIQUE_LOGO_URL =
  '/assets/aistudio/image_6_909f5372.png';

export const CHARTE_GRAPHIQUE_LOGO_TRANSPARENT_URL =
  '/assets/aistudio/alliage_logo__3__0756151d.png';

export const CHARTE_GRAPHIQUE_LOGO_DARK_URL =
  '/assets/aistudio/alliage_logo__2__c607794f.png';

export interface BrandColorSpec {
  id: string;
  name: string;
  role: string;
  hex: string;
  rgb: string;
  cmyk: string;
  tier: 'institutional' | 'editorial';
  darkText: boolean;
}

export interface PressPhotoAsset {
  id: string;
  url: string;
  downloadName: string;
  title: string;
  category: string;
  formatLabel: string;
  location: string;
  credit: string;
  alt: string;
  aspectClass: string;
  objectPositionClass: string;
  objectFitClass?: string;
  frameBgClass?: string;
  featuredSpan?: boolean;
}

export interface BrandTypefaceSpec {
  family: string;
  cssFamily: string;
  role: string;
  weights: string;
  usage: string;
  specimen: string;
  sampleClass: string;
}

/**
 * Official chromatic system extracted from Pages 05 & 20 of
 * ALLIAGE — Charte Graphique Officielle (Édition 2026 · V1.0).
 */
export const BRAND_COLOR_SPECS: BrandColorSpec[] = [
  {
    id: 'vert-alliage',
    name: 'Vert ALLIAGE',
    role: 'Institutionnel · Maroc',
    hex: '#006233',
    rgb: '0 · 98 · 51',
    cmyk: '100 · 0 · 48 · 62',
    tier: 'institutional',
    darkText: false,
  },
  {
    id: 'rouge-alliage',
    name: 'Rouge ALLIAGE',
    role: 'Institutionnel · Accent',
    hex: '#C1272D',
    rgb: '193 · 39 · 45',
    cmyk: '0 · 80 · 77 · 24',
    tier: 'institutional',
    darkText: false,
  },
  {
    id: 'bleu-alliage',
    name: 'Bleu ALLIAGE',
    role: 'Institutionnel · Primaire',
    hex: '#020584',
    rgb: '2 · 5 · 132',
    cmyk: '98 · 96 · 0 · 48',
    tier: 'institutional',
    darkText: false,
  },
  {
    id: 'noir-profond',
    name: 'Noir profond',
    role: 'Typographie & Structure',
    hex: '#17191D',
    rgb: '23 · 25 · 29',
    cmyk: '75 · 65 · 58 · 82',
    tier: 'institutional',
    darkText: false,
  },
  {
    id: 'blanc',
    name: 'Blanc',
    role: 'Surface dominante',
    hex: '#FFFFFF',
    rgb: '255 · 255 · 255',
    cmyk: '0 · 0 · 0 · 0',
    tier: 'institutional',
    darkText: true,
  },
  {
    id: 'ivoire',
    name: 'Ivoire',
    role: 'Fond éditorial',
    hex: '#F5F3EF',
    rgb: '245 · 243 · 239',
    cmyk: 'Papier teinté',
    tier: 'editorial',
    darkText: true,
  },
  {
    id: 'gris-clair',
    name: 'Gris clair',
    role: 'Filets & grilles',
    hex: '#E8E8E5',
    rgb: '232 · 232 · 229',
    cmyk: '8 · 6 · 9 · 0',
    tier: 'editorial',
    darkText: true,
  },
  {
    id: 'gris-editorial',
    name: 'Gris éditorial',
    role: 'Métadonnées',
    hex: '#777777',
    rgb: '119 · 119 · 119',
    cmyk: '0 · 0 · 0 · 55',
    tier: 'editorial',
    darkText: false,
  },
];

export const BRAND_PROPORTIONS = [
  { label: 'Blanc & Ivoire', percent: 65, bg: '#F5F3EF', border: true },
  { label: 'Noir & Gris', percent: 20, bg: '#17191D', border: false },
  { label: 'Triade institutionnelle', percent: 15, bg: '#020584', border: false },
];

export const LOGO_USAGE_RULES = {
  printMin: '28 mm',
  digitalMin: '120 px',
  clearSpace: 'Marge minimale = X (hauteur de la barre du A)',
  forbidden: [
    'Déformation ou étirement du logotype',
    'Recoloration des branches vert, rouge ou bleu',
    'Suppression de la signature « Deux nations, une ambition »',
    'Ombres portées, contours ajoutés ou rotation',
  ],
};

export const BRAND_TYPEFACES: BrandTypefaceSpec[] = [
  {
    family: 'Playfair',
    cssFamily: 'Playfair Display',
    role: 'Police principale institutionnelle',
    weights: 'Medium 500 · SemiBold 600 · Bold 700 · Italic',
    usage: 'Titres principaux, citations, couvertures et éditoriaux.',
    specimen: 'Deux nations, une ambition',
    sampleClass:
      'font-serif text-[26px] sm:text-[30px] font-semibold leading-[1.15] tracking-[-0.015em] text-[#17191D]',
  },
  {
    family: 'Poppins',
    cssFamily: 'Poppins',
    role: 'Police secondaire éditoriale',
    weights: 'Light 300 · Regular 400 · Medium 500 · SemiBold 600',
    usage: 'Sous-titres, texte courant, interfaces numériques et légendes.',
    specimen:
      'Alliage rassemble des femmes et des hommes des deux rives engagés dans la culture, le sport et l’associatif.',
    sampleClass:
      "font-['Poppins',sans-serif] text-[14px] leading-[1.65] text-[#17191D]",
  },
  {
    family: 'Spline Sans Mono',
    cssFamily: 'Spline Sans Mono',
    role: 'Données & spécifications',
    weights: 'Regular 400 · Medium 500 · Tabular Nums',
    usage: 'Codes chromatiques, dates, index de planches et repères chiffrés.',
    specimen: '12 MEMBRES · 08 DOMAINES · 28/08/2026 · #020584',
    sampleClass:
      "font-['Spline_Sans_Mono',monospace] text-[12px] tracking-[0.04em] text-[#17191D] tabular-nums",
  },
];

/**
 * Approved editorial photography supplied alongside the 2026 graphic charter.
 * Image 6 is the official logo asset and is exposed separately in the logo kit.
 */
export const PRESS_PHOTOS: PressPhotoAsset[] = [
  {
    id: 'press-photo-audience-wide',
    url: '/assets/aistudio/image_1_631b6d1f.png',
    downloadName: 'ALLIAGE-Rencontre-Institutionnelle-Palais-Royal-16x9.png',
    title: 'Rencontres institutionnelles et dialogue franco-marocain',
    category: 'Rencontre officielle',
    formatLabel: '16:9',
    location: 'Palais Royal de Rabat',
    credit: '© ALLIAGE — Archives officielles 2026',
    alt: 'Délégation ALLIAGE reçue par André Azoulay au Palais Royal de Rabat (vue panoramique)',
    aspectClass: 'aspect-[16/9]',
    objectPositionClass: 'object-center',
    featuredSpan: true,
  },
  {
    id: 'press-photo-portrait-01',
    url: '/assets/aistudio/image_3_5fe056c5.png',
    downloadName: 'ALLIAGE-Portrait-Membre-Fondateur-3x4.png',
    title: 'Portrait de membre fondateur',
    category: 'Portrait studio',
    formatLabel: '3:4',
    location: 'Studio officiel',
    credit: '© ALLIAGE — Photothèque presse',
    alt: 'Portrait studio officiel d’un membre fondateur du réseau ALLIAGE sur fond blanc',
    aspectClass: 'aspect-[3/4] lg:aspect-auto lg:flex-1 lg:min-h-0',
    objectPositionClass: 'object-top',
  },
  {
    id: 'press-photo-delegation-arches',
    url: '/assets/aistudio/image_2_28ca2eae.png',
    downloadName: 'ALLIAGE-Delegation-Patrimoine-Palais-Royal-4x3.png',
    title: 'Délégation ALLIAGE dans un cadre architectural patrimonial',
    category: 'Patrimoine & délégation',
    formatLabel: '4:3',
    location: 'Palais Royal de Rabat',
    credit: '© ALLIAGE — Archives officielles 2026',
    alt: 'Délégation ALLIAGE réunie sous les arches du Palais Royal de Rabat avec André Azoulay',
    aspectClass: 'aspect-[4/3]',
    objectPositionClass: 'object-center',
  },
  {
    id: 'press-photo-audience-dossier',
    url: '/assets/aistudio/image_4_06092f81.png',
    downloadName: 'ALLIAGE-Audience-Dossier-Officiel-16x9.png',
    title: 'Audience institutionnelle & dossier officiel ALLIAGE',
    category: 'Presse & vidéo',
    formatLabel: '16:9',
    location: 'Palais Royal de Rabat',
    credit: '© ALLIAGE — Archives officielles 2026',
    alt: 'Rencontre au Palais Royal de Rabat autour du dossier officiel du réseau ALLIAGE',
    aspectClass: 'aspect-[4/3]',
    objectPositionClass: 'object-center',
  },
  {
    id: 'press-photo-portrait-02',
    url: '/assets/aistudio/image_5_fe784881.png',
    downloadName: 'ALLIAGE-Portrait-Fondateur-Studio-1x1.png',
    title: 'Portrait de membre fondateur',
    category: 'Portrait studio',
    formatLabel: '1:1',
    location: 'Studio officiel',
    credit: '© ALLIAGE — Photothèque presse',
    alt: 'Portrait studio officiel d’un membre fondateur du réseau ALLIAGE',
    aspectClass: 'aspect-[4/3]',
    objectPositionClass: 'object-center',
    objectFitClass: 'object-contain',
    frameBgClass: 'bg-[#F5F3EF] p-2.5',
  },
];

export const EDITORIAL_GUIDELINES = {
  recommended: [
    'Utiliser le logo officiel intact sur fond Blanc (#FFFFFF) ou Ivoire (#F5F3EF).',
    'Respecter la hiérarchie Playfair (titres) + Poppins (corps).',
    'Laisser au moins 30 % d’espace blanc dans chaque mise en page.',
    'Limiter les couleurs vives aux accents, repères et filets.',
    'Privilégier des photographies documentaires en lumière naturelle.',
  ],
  forbidden: [
    'Redessiner, déformer, recolorer ou pivoter le logotype.',
    'Multiplier les drapeaux omniprésents ou clichés touristiques.',
    'Utiliser des effets 3D décoratifs, ombres portées ou dégradés.',
    'Surcharger les grilles ou utiliser des polices hors charte.',
    'Adopter un ton partisan ou inventer des citations.',
  ],
};

export function buildInstitutionalPressBrief(
  siteSettings: SiteSettings,
  domains: DomainItem[],
  members: Member[]
): string {
  const founders = members.filter((m) => m.category === 'Fondateur');
  const institutionalColors = BRAND_COLOR_SPECS.filter(
    (c) => c.tier === 'institutional'
  );
  const editorialColors = BRAND_COLOR_SPECS.filter(
    (c) => c.tier === 'editorial'
  );

  return [
    'ALLIAGE — Deux Nations. Une Ambition.',
    'DOSSIER DE PRÉSENTATION & CHARTE GRAPHIQUE OFFICIELLE (ÉDITION 2026 · V1.0)',
    '=========================================================================',
    '',
    `Principe fondateur : « ${siteSettings.foundingPrinciple} »`,
    'Création officielle : 28 août 2026',
    'Président d’honneur : André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI (audience du 19 octobre 2026 au Palais Royal de Rabat)',
    `Directeur de la publication : ${siteSettings.publicationDirector}`,
    `Contact presse : ${siteSettings.pressEmail} | ${siteSettings.phone}`,
    'Portail officiel : https://alliage.net',
    '',
    `${domains.length} DOMAINES D’ACTION :`,
    ...domains.map((d) => `- ${d.name} : ${d.description}`),
    '',
    'MEMBRES FONDATEURS :',
    ...founders.map((m) => `- ${m.fullName} — ${m.title}`),
    '',
    'PALETTE CHROMATIQUE OFFICIELLE (PRINT CMJN & DIGITAL HEX / RVB) :',
    ...institutionalColors.map(
      (c) => `- ${c.name} : ${c.hex} | RVB(${c.rgb}) | CMJN(${c.cmyk})`
    ),
    '',
    'COULEURS COMPLÉMENTAIRES ÉDITORIALES :',
    ...editorialColors.map(
      (c) => `- ${c.name} : ${c.hex} | RVB(${c.rgb}) | CMJN(${c.cmyk})`
    ),
    'Proportions recommandées : 65 % Blanc & Ivoire · 20 % Noir & Gris · 15 % Triade institutionnelle.',
    '',
    'SYSTÈME TYPOGRAPHIQUE :',
    ...BRAND_TYPEFACES.map((t) => `- ${t.family} (${t.role}) : ${t.usage}`),
    '',
    'RÈGLES DU LOGOTYPE OFFICIEL :',
    `- Taille minimale Print : ${LOGO_USAGE_RULES.printMin}`,
    `- Taille minimale Digital : ${LOGO_USAGE_RULES.digitalMin}`,
    `- Zone d’exclusion : ${LOGO_USAGE_RULES.clearSpace}`,
    ...LOGO_USAGE_RULES.forbidden.map((rule) => `- Interdit : ${rule}`),
  ].join('\n');
}
