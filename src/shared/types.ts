export type UserRole =
  | 'Super administrateur'
  | 'Administrateur'
  | 'Éditeur'
  | 'Contributeur';

export type EditorialCategory =
  | 'Actualité'
  | 'Communiqué'
  | 'Tribune'
  | 'Édito'
  | 'Portrait'
  | 'Revue de presse';

export type ArticleStatus = 'draft' | 'scheduled' | 'published';

export type ProposalStatus =
  | 'Reçue'
  | "En cours d'examen"
  | 'Retenue'
  | 'Publiée'
  | 'Non retenue';

export type ApplicationStatus =
  | 'Reçue'
  | "En cours d'examen"
  | 'Entretien'
  | 'Acceptée'
  | 'Non retenue';

export type MemberCategory =
  | "Président d'honneur"
  | 'Fondateur'
  | 'Membre actif'
  | 'Membre contributeur';

export type ActionDomainId =
  | 'culture'
  | 'sport'
  | 'jeunesse'
  | 'emploi'
  | 'associatif'
  | 'citoyennete'
  | 'social'
  | 'sante';

export interface DomainItem {
  id: ActionDomainId;
  name: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

export interface TimelineMilestone {
  id: string;
  date: string;
  title: string;
  description: string;
  verified: boolean;
  order: number;
}

export interface Author {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatarUrl?: string;
}

export interface CategoryItem {
  id: string;
  name: EditorialCategory | (string & {});
  slug: string;
  description: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  category: EditorialCategory | (string & {});
  excerpt: string;
  content: string;
  imageUrl: string;
  imageAlt: string;
  imageCaption?: string;
  authorId: string;
  status: ArticleStatus;
  publishedAt: string;
  scheduledAt?: string;
  updatedAt?: string;
  location?: string;
  tags?: string[];
  featured: boolean;
  sources: string[];
  seoTitle: string;
  seoDescription: string;
  canonicalUrl?: string;
}

export interface Member {
  id: string;
  slug: string;
  fullName: string;
  category: MemberCategory;
  title: string;
  shortBio: string;
  fullBio: string;
  expertise: string[];
  domainId: ActionDomainId;
  roleInAlliage: string;
  city: string;
  photoUrl?: string;
  verified: boolean;
}

export interface ActionInitiative {
  id: string;
  slug: string;
  title: string;
  domainId: ActionDomainId;
  date: string;
  location: string;
  summary: string;
  description: string;
  objectives: string[];
  participants: string[];
  outcomes: string;
  imageUrl: string;
  imageAlt: string;
  relatedArticleSlugs: string[];
  verified: boolean;
}

export interface AlmanachProposal {
  id: string;
  slug: string;
  title: string;
  category: string;
  firstName: string;
  city: string;
  email?: string;
  consentPublicIdentity: boolean;
  consentPrivacy: boolean;
  description: string;
  expectedImpact: string;
  objectives?: string[];
  status: ProposalStatus;
  adminNotes?: string;
  createdAt: string;
  publishedAt?: string;
}

export interface PublicAlmanachProposal {
  id: string;
  slug: string;
  title: string;
  category: string;
  authorLabel: string;
  description: string;
  expectedImpact: string;
  objectives?: string[];
  status: ProposalStatus;
  publishedAt?: string;
}

export interface AlliageEvent {
  id: string;
  slug: string;
  title: string;
  type: 'Conférence' | 'Rencontre' | 'Participation institutionnelle' | 'Activité culturelle';
  date: string;
  displayDate: string;
  location: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  registrationUrl?: string;
  report?: string;
  isPast: boolean;
  verified: boolean;
}

export interface PressRelease {
  id: string;
  title: string;
  date: string;
  summary: string;
  content: string;
  category: 'Communiqué officiel' | 'Annonce institutionnelle';
}

export interface MembershipApplication {
  id: string;
  fullName: string;
  email: string;
  city: string;
  activity: string;
  expertise: string;
  motivation: string;
  contribution: string;
  availability: string;
  consentPrivacy: boolean;
  status: ApplicationStatus;
  createdAt: string;
  adminNotes?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  consent: boolean;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  alt: string;
  type: 'image' | 'document';
  uploadedAt: string;
}

export interface RedirectRule {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
}

export interface PageContent {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  sections: {
    id: string;
    heading: string;
    body: string;
  }[];
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export interface SeoSettings {
  siteName: string;
  canonicalBaseUrl: string;
  defaultTitle: string;
  defaultDescription: string;
  redirects: RedirectRule[];
}

export interface SiteSettings {
  brandName: string;
  slogan: string;
  foundingPrinciple: string;
  contactEmail: string;
  pressEmail: string;
  phone: string;
  publicationDirector: string;
  hostInfo: string;
  socialLinks: {
    linkedin: string;
    instagram: string;
    x: string;
    facebook: string;
  };
  defaultLanguage: 'fr';
  arabicReady: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  assignedArticleIds?: string[];
}

export interface PublicBootstrapData {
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
  publishedProposals: PublicAlmanachProposal[];
  events: AlliageEvent[];
  pressReleases: PressRelease[];
  media: MediaAsset[];
}
