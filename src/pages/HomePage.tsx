import {
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Mail,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AlliageLogo } from '../components/AlliageLogo';
import { EditorialImage } from '../components/EditorialImage';
import { DomainIcon, MemberCardHeader } from '../components/MemberVisuals';
import { SeoHead } from '../components/SeoHead';
import { formatFrenchDate } from '../i18n/locale';
import { apiPost } from '../lib/api';
import type { Member, PublicBootstrapData } from '../shared/types';
import {
  calculateReadingTime,
  validateNewsletterInput,
} from '../shared/validation';

interface HomePageProps {
  data: PublicBootstrapData;
  onNavigate: (to: string) => void;
}

const DOMAIN_ACCENTS = [
  'hover:border-t-[#074FA9]',
  'hover:border-t-[#058F37]',
  'hover:border-t-[#E10407]',
  'hover:border-t-[#090C14]',
];

type NetworkFocusFilter = 'featured' | 'governance' | 'expertise';

const NETWORK_TABS: { id: NetworkFocusFilter; label: string }[] = [
  { id: 'featured', label: 'Sélection fondatrice' },
  { id: 'governance', label: 'Gouvernance & Citoyenneté' },
  { id: 'expertise', label: 'Culture, Économie & Sport' },
];

const FOUNDING_PILLARS = [
  {
    title: 'Indépendance non partisane',
    detail:
      'Aucune attache politique : une liberté de parole et d’initiative dédiée à l’intérêt général.',
  },
  {
    title: 'Réciprocité franco-marocaine',
    detail:
      'Des projets pensés et copilotés entre les deux rives de la Méditerranée.',
  },
  {
    title: 'Preuves par les réalisations',
    detail:
      'Priorité aux actions mesurables, à la transmission et au suivi des engagements.',
  },
];

const ALMANACH_STEPS = [
  { step: '01', title: 'Dépôt confidentiel' },
  { step: '02', title: 'Instruction thématique' },
  { step: '03', title: 'Examen collégial' },
  { step: '04', title: 'Publication & suivi' },
];

export function HomePage({ data, onNavigate }: HomePageProps) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [newsletterSuccess, setNewsletterSuccess] = useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [networkFilter, setNetworkFilter] =
    useState<NetworkFocusFilter>('featured');

  const homePage = data.pages.find(
    (p) => p.id === 'page-accueil' || p.slug === '/'
  );
  const heroSec = homePage?.sections.find((s) => s.id === 'hero-eyebrow');
  const visionSec = homePage?.sections.find((s) => s.id === 'vision');
  const almanachSec = homePage?.sections.find(
    (s) => s.id === 'almanach-spotlight'
  );
  const ctaSec = homePage?.sections.find((s) => s.id === 'cta-rejoindre');
  const newsletterSec = homePage?.sections.find((s) => s.id === 'newsletter');
  const visionParagraphs = visionSec?.body
    ? visionSec.body.split(/\n\s*\n/).filter(Boolean)
    : [];

  const leadArticle = data.articles[0];
  const secondaryArticles = data.articles.slice(1, 3);
  const leadAction = data.actions[0];
  const otherActions = data.actions.slice(1, 3);
  const latestProposal = data.publishedProposals[0];
  const featuredEvents = useMemo(() => {
    const upcoming = data.events.filter((e) => !e.isPast);
    const past = data.events.filter((e) => e.isPast);
    return [...upcoming, ...past].slice(0, 2);
  }, [data.events]);
  const latestPressRelease = data.pressReleases[0];

  const showcasedMembers: Member[] = useMemo(() => {
    if (networkFilter === 'governance') {
      return data.members
        .filter(
          (m) =>
            m.category === "Président d'honneur" ||
            m.domainId === 'citoyennete' ||
            m.domainId === 'associatif'
        )
        .slice(0, 6);
    }
    if (networkFilter === 'expertise') {
      return data.members
        .filter((m) =>
          ['emploi', 'culture', 'sport', 'jeunesse', 'social', 'sante'].includes(
            m.domainId
          )
        )
        .slice(0, 6);
    }
    return data.members.slice(0, 6);
  }, [data.members, networkFilter]);

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError(null);
    setNewsletterSuccess(null);

    const check = validateNewsletterInput({ email, consent });
    if (!check.valid) {
      setNewsletterError(
        check.errors.email || check.errors.consent || 'Vérifiez votre saisie.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiPost<{ ok: boolean; message: string }>(
        '/api/newsletter',
        { email, consent }
      );
      setNewsletterSuccess(res.message);
      setEmail('');
      setConsent(false);
    } catch (err: unknown) {
      const message =
        typeof err === 'object' && err && 'error' in err
          ? String((err as { error: string }).error)
          : 'Une erreur est survenue lors de l’inscription.';
      setNewsletterError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: data.siteSettings.brandName,
    url: data.seoSettings.canonicalBaseUrl,
    slogan: data.siteSettings.slogan,
    email: data.siteSettings.contactEmail,
    telephone: data.siteSettings.phone,
    foundingDate: '2026-08-28',
    description: data.seoSettings.defaultDescription,
  };

  const sortedTimeline = useMemo(
    () => [...data.timeline].sort((a, b) => a.order - b.order),
    [data.timeline]
  );

  return (
    <div>
      <SeoHead
        title={homePage?.seoTitle || data.seoSettings.defaultTitle}
        description={homePage?.seoDescription || data.seoSettings.defaultDescription}
        canonicalPath="/"
        structuredData={orgSchema}
      />

      {/* Section 1 — Editorial Hero & Full Uncropped Palais Royal Showcase */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5060]">
                <span className="h-[2px] w-7 bg-[#058F37]" aria-hidden="true" />
                <span>{heroSec?.heading || 'Rabat · Paris / Société civile'}</span>
              </div>

              <h1 className="mt-3 sm:mt-4 font-serif text-[2.15rem] leading-[1.08] font-semibold tracking-tight text-[#090C14] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                {homePage?.title || data.siteSettings.brandName}
                <span className="mt-1.5 sm:mt-2 block text-[1.45rem] font-normal italic text-[#074FA9] sm:text-3xl lg:text-[2.15rem]">
                  {data.siteSettings.slogan}
                </span>
              </h1>

              <p className="mt-4 sm:mt-5 max-w-xl text-[15px] leading-relaxed text-[#4A5060] sm:text-lg">
                {homePage?.subtitle ||
                  'Un réseau indépendant qui rapproche les sociétés marocaine et française, encourage le dialogue et transforme les idées en initiatives concrètes.'}
              </p>

              <div className="mt-5 sm:mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <a
                  href="/a-propos"
                  onClick={(e) => handleLink(e, '/a-propos')}
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-[#074FA9] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#053B80]"
                >
                  Découvrir ALLIAGE
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/rejoindre"
                  onClick={(e) => handleLink(e, '/rejoindre')}
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center whitespace-nowrap border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-[#090C14] transition-colors hover:border-[#090C14] hover:bg-slate-50"
                >
                  Rejoindre le réseau
                </a>
              </div>

              <div className="mt-5 sm:mt-6 border-t border-slate-100 pt-3.5 sm:pt-4">
                <a
                  href="/almanach#soumettre"
                  onClick={(e) => handleLink(e, '/almanach#soumettre')}
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 py-1 text-xs font-medium text-[#04762D] hover:underline underline-offset-4"
                >
                  <span>Déposer une proposition citoyenne dans L’Almanach</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <figure className="w-full overflow-hidden border border-slate-200 bg-[#F7F8FA] shadow-[0_20px_50px_-30px_rgba(9,12,20,0.3)]">
                <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
                  <span className="bg-[#058F37]" />
                  <span className="bg-[#E10407]" />
                  <span className="bg-[#074FA9]" />
                </div>
                <img
                  src="/assets/alliage/rencontre-alliage-andre-azoulay-9e7bfda1.jpg"
                  alt="Délégation complète des membres du réseau ALLIAGE reçue au Palais Royal de Rabat avec André Azoulay"
                  referrerPolicy="no-referrer"
                  className="block h-auto w-full object-contain"
                />
                <figcaption className="flex flex-col gap-2 border-t border-slate-200 bg-white px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <AlliageLogo layout="mark" className="h-9 w-9 shrink-0" />
                    <div className="text-left min-w-0">
                      <p className="font-serif text-xs font-semibold text-[#090C14]">
                        Fig. 1 · Palais Royal de Rabat · 19 octobre 2026
                      </p>
                      <p className="text-[11px] text-[#4A5060]">
                        {heroSec?.body ||
                          'Les membres d’ALLIAGE avec André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI et président d’honneur'}
                      </p>
                    </div>
                  </div>
                  <a
                    href="/actualites/audience-palais-royal-rabat-andre-azoulay"
                    onClick={(e) =>
                      handleLink(
                        e,
                        '/actualites/audience-palais-royal-rabat-andre-azoulay'
                      )
                    }
                    className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1 text-xs sm:text-[11px] font-semibold text-[#074FA9] hover:underline whitespace-nowrap"
                  >
                    Lire le communiqué
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Full-width 4-column Interactive Institutional Anchor Strip (2x2 on mobile) */}
          <div className="mt-8 grid grid-cols-2 gap-px border border-slate-200 bg-slate-200 lg:mt-14 lg:grid-cols-4">
            <a
              href="/a-propos"
              onClick={(e) => handleLink(e, '/a-propos')}
              className="group flex flex-col justify-between bg-[#F7F8FA] p-3.5 transition-colors hover:bg-white sm:p-5"
            >
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                  Fondation officielle
                </p>
                <p className="mt-1 sm:mt-1.5 font-serif text-base font-semibold text-[#090C14] tabular-nums sm:text-xl group-hover:text-[#074FA9]">
                  28 août 2026
                </p>
              </div>
              <p className="mt-2 flex items-center justify-between text-[11px] sm:text-xs text-[#4A5060]">
                <span>
                  {
                    data.members.filter((m) => m.category === 'Fondateur')
                      .length
                  }{' '}
                  membres fondateurs
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#074FA9]"
                  aria-hidden="true"
                />
              </p>
            </a>

            <a
              href="/nos-actions/audience-palais-royal-rabat-18-propositions"
              onClick={(e) =>
                handleLink(
                  e,
                  '/nos-actions/audience-palais-royal-rabat-18-propositions'
                )
              }
              className="group flex flex-col justify-between bg-[#F7F8FA] p-3.5 transition-colors hover:bg-white sm:p-5"
            >
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                  Audience fondatrice
                </p>
                <p className="mt-1 sm:mt-1.5 font-serif text-base font-semibold text-[#090C14] tabular-nums sm:text-xl group-hover:text-[#074FA9]">
                  19 octobre 2026
                </p>
              </div>
              <p className="mt-2 flex items-center justify-between text-[11px] sm:text-xs text-[#4A5060]">
                <span>Palais Royal de Rabat</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#074FA9]"
                  aria-hidden="true"
                />
              </p>
            </a>

            <a
              href="/nos-actions"
              onClick={(e) => handleLink(e, '/nos-actions')}
              className="group flex flex-col justify-between bg-[#F7F8FA] p-3.5 transition-colors hover:bg-white sm:p-5"
            >
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                  Champs d’engagement
                </p>
                <p className="mt-1 sm:mt-1.5 font-serif text-base font-semibold text-[#04762D] tabular-nums sm:text-xl">
                  {data.domains.length} domaines
                </p>
              </div>
              <p className="mt-2 flex items-center justify-between text-[11px] sm:text-xs text-[#4A5060]">
                <span>De la culture à la santé</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#04762D]"
                  aria-hidden="true"
                />
              </p>
            </a>

            <a
              href="/almanach"
              onClick={(e) => handleLink(e, '/almanach')}
              className="group flex flex-col justify-between bg-[#F7F8FA] p-3.5 transition-colors hover:bg-white sm:p-5"
            >
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                  Corpus citoyen
                </p>
                <p className="mt-1 sm:mt-1.5 font-serif text-base font-semibold text-[#074FA9] tabular-nums sm:text-xl">
                  18 propositions
                </p>
              </div>
              <p className="mt-2 flex items-center justify-between text-[11px] sm:text-xs text-[#4A5060]">
                <span>Socle initial de L’Almanach</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#074FA9]"
                  aria-hidden="true"
                />
              </p>
            </a>
          </div>
        </div>
      </section>

      {/* Section 2 — Notre vision, Piliers & Chronologie fondatrice */}
      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#04762D]">
                Notre vision
              </p>
              <h2 className="mt-3 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl">
                {visionSec?.heading || 'La diplomatie citoyenne par l’action'}
              </h2>

              <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
                {FOUNDING_PILLARS.map((pillar) => (
                  <div key={pillar.title} className="py-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#090C14]">
                      {pillar.title}
                    </dt>
                    <dd className="mt-1 text-xs leading-relaxed text-[#4A5060]">
                      {pillar.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-8 lg:col-span-8">
              <blockquote className="border-y border-slate-200 bg-white px-4 py-5 font-serif text-lg italic leading-relaxed text-[#090C14] sm:px-8 sm:py-6 sm:text-2xl">
                « {data.siteSettings.foundingPrinciple} »
              </blockquote>

              <div className="grid grid-cols-1 gap-6 text-sm leading-relaxed text-[#4A5060] sm:grid-cols-2 sm:text-[15px]">
                {visionParagraphs.length >= 2 ? (
                  visionParagraphs.map((para, idx) => <p key={idx}>{para}</p>)
                ) : (
                  <>
                    <p>
                      Né le 28 août 2026 de la volonté de douze fondateurs issus
                      de la culture, du sport, de l’entreprise, de la
                      technologie et du secteur associatif, ALLIAGE prolonge
                      l’amitié historique entre la France et le Maroc au niveau
                      de la société civile.
                    </p>
                    <p>
                      Totalement indépendant de toute attache partisane, le
                      réseau privilégie la méthode, la réciprocité et la mesure
                      des réalisations concrètes plutôt que les déclarations
                      d’intention.
                    </p>
                  </>
                )}
              </div>

              {sortedTimeline.length > 0 && (
                <div className="border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5060]">
                      Repères chronologiques
                    </span>
                    <a
                      href="/a-propos"
                      onClick={(e) => handleLink(e, '/a-propos')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#074FA9] hover:underline"
                    >
                      Histoire complète
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {sortedTimeline.slice(0, 2).map((ms) => (
                      <div key={ms.id} className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#04762D] tabular-nums">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{ms.date}</span>
                        </div>
                        <h3 className="font-serif text-base font-semibold text-[#090C14]">
                          {ms.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-[#4A5060]">
                          {ms.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 — Nos domaines d'action */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
                {data.domains.length} champs d’engagement
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl">
                Nos domaines d’action
              </h2>
            </div>
            <a
              href="/nos-actions"
              onClick={(e) => handleLink(e, '/nos-actions')}
              className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#074FA9] hover:underline underline-offset-4"
            >
              Explorer toutes nos actions
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 min-[360px]:grid-cols-2 gap-px border border-slate-200 bg-slate-200 lg:grid-cols-4">
            {data.domains.map((domain, index) => {
              const actionsCount = data.actions.filter(
                (a) => a.domainId === domain.id
              ).length;
              const membersCount = data.members.filter(
                (m) => m.domainId === domain.id
              ).length;
              return (
                <a
                  key={domain.id}
                  href={`/nos-actions?domaine=${domain.id}`}
                  onClick={(e) =>
                    handleLink(e, `/nos-actions?domaine=${domain.id}`)
                  }
                  className={`group flex flex-col justify-between border-t-2 border-t-transparent bg-white p-4 sm:p-6 transition-colors hover:bg-[#F7F8FA] ${
                    DOMAIN_ACCENTS[index % DOMAIN_ACCENTS.length]
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="font-mono text-[11px] sm:text-xs text-[#4A5060] tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center border border-slate-200 bg-[#F7F8FA] text-[#090C14] transition-colors group-hover:border-[#074FA9]/40 group-hover:bg-white group-hover:text-[#074FA9]">
                        <DomainIcon domainId={domain.id} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </span>
                    </div>
                    <h3 className="mt-3 sm:mt-4 font-serif text-lg sm:text-xl font-semibold text-[#090C14] transition-colors group-hover:text-[#074FA9]">
                      {domain.name}
                    </h3>
                    <p className="mt-1.5 sm:mt-2.5 text-xs sm:text-sm leading-relaxed text-[#4A5060]">
                      {domain.description}
                    </p>
                  </div>
                  <div className="mt-4 sm:mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:pt-3.5 text-[11px] sm:text-xs">
                    <span className="text-[#4A5060] tabular-nums truncate">
                      {membersCount} référent{membersCount > 1 ? 's' : ''}
                      {actionsCount > 0
                        ? ` · ${actionsCount} action${actionsCount > 1 ? 's' : ''}`
                        : ''}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#090C14] group-hover:text-[#074FA9]">
                      <span className="hidden sm:inline">Explorer</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4 — Nos actions concrètes (Lead Feature + 2 Initiatives) */}
      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C40406]">
                Réalisations &amp; chantiers
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl">
                Nos actions concrètes
              </h2>
            </div>
            <a
              href="/nos-actions"
              onClick={(e) => handleLink(e, '/nos-actions')}
              className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#090C14] hover:text-[#074FA9]"
            >
              Archives &amp; fiches initiatives
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {leadAction && (
            <article className="group mt-7 sm:mt-10 grid grid-cols-1 overflow-hidden border border-slate-200 bg-white lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="h-full overflow-hidden border-b border-slate-200 bg-[#EFF2F6] lg:border-b-0 lg:border-r">
                  <img
                    src={leadAction.imageUrl}
                    alt={leadAction.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] aspect-[4/3] lg:aspect-auto"
                  />
                </div>
              </div>
              <div className="flex flex-col justify-between p-4 sm:p-8 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4A5060]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#04762D]">
                      <DomainIcon
                        domainId={leadAction.domainId}
                        className="h-3.5 w-3.5"
                      />
                      <span>
                        {data.domains.find((d) => d.id === leadAction.domainId)
                          ?.name ?? 'Coopération'}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{leadAction.date}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{leadAction.location}</span>
                    </span>
                  </div>

                  <h3 className="mt-4 font-serif text-2xl font-semibold leading-snug text-[#090C14] sm:text-3xl">
                    <a
                      href={`/nos-actions/${leadAction.slug}`}
                      onClick={(e) =>
                        handleLink(e, `/nos-actions/${leadAction.slug}`)
                      }
                      className="transition-colors hover:text-[#074FA9]"
                    >
                      {leadAction.title}
                    </a>
                  </h3>

                  <p className="mt-4 text-sm leading-relaxed text-[#4A5060] sm:text-base">
                    {leadAction.summary}
                  </p>

                  {leadAction.outcomes && (
                    <div className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-[#1E2430]">
                      <span className="font-semibold uppercase tracking-wider text-[#4A5060]">
                        Impact constaté :{' '}
                      </span>
                      <span>{leadAction.outcomes}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 border-t border-slate-100 pt-3 sm:pt-4">
                  <a
                    href={`/nos-actions/${leadAction.slug}`}
                    onClick={(e) =>
                      handleLink(e, `/nos-actions/${leadAction.slug}`)
                    }
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-[#074FA9] hover:underline underline-offset-4"
                  >
                    Consulter la fiche action complète
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          )}

          {otherActions.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-8 lg:gap-8">
              {otherActions.map((action) => {
                const domainName =
                  data.domains.find((d) => d.id === action.domainId)?.name ??
                  'Coopération';
                return (
                  <article
                    key={action.id}
                    className="group flex flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300"
                  >
                    <EditorialImage
                      src={action.imageUrl}
                      alt={action.imageAlt}
                      aspectClass="aspect-[16/9]"
                      zoomOnHover
                    />
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#04762D]">
                            <DomainIcon
                              domainId={action.domainId}
                              className="h-3.5 w-3.5"
                            />
                            <span>{domainName}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{action.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{action.location}</span>
                        </div>
                        <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-[#090C14]">
                          <a
                            href={`/nos-actions/${action.slug}`}
                            onClick={(e) =>
                              handleLink(e, `/nos-actions/${action.slug}`)
                            }
                            className="transition-colors hover:text-[#074FA9]"
                          >
                            {action.title}
                          </a>
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
                          {action.summary}
                        </p>
                      </div>
                      <div className="mt-6 border-t border-slate-100 pt-3 sm:pt-4">
                        <a
                          href={`/nos-actions/${action.slug}`}
                          onClick={(e) =>
                            handleLink(e, `/nos-actions/${action.slug}`)
                          }
                          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-[#074FA9] hover:underline underline-offset-4"
                        >
                          Consulter la fiche action
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 5 — L'Almanach (Civic Proposals Platform & Live Published Spotlight) */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-start gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="space-y-4 lg:col-span-6">
              <EditorialImage
                src="/src/assets/images/almanach_editorial_desk_1794663505348.jpg"
                alt="L’Almanach ALLIAGE — Espace citoyen de propositions franco-marocaines"
                aspectClass="aspect-[4/3]"
                caption="L’Almanach : laboratoire d’idées et de propositions citoyennes Maroc–France."
              />

              <div className="grid grid-cols-2 gap-px border border-slate-200 bg-slate-200 sm:grid-cols-4">
                {ALMANACH_STEPS.map((item) => (
                  <div key={item.step} className="bg-[#F7F8FA] p-3.5">
                    <span className="block font-mono text-[11px] font-semibold text-[#04762D] tabular-nums">
                      {item.step}
                    </span>
                    <span className="mt-1 block text-xs font-medium text-[#090C14]">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#04762D]">
                Plateforme citoyenne de propositions
              </p>
              <h2 className="mt-3 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl lg:text-4xl">
                {almanachSec?.heading ||
                  'L’Almanach — Faire émerger les idées, construire l’avenir.'}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#4A5060]">
                {almanachSec?.body ||
                  'Tout citoyen, entrepreneur, chercheur ou acteur associatif peut soumettre une proposition concrète destinée à renforcer la relation entre le Maroc et la France. Chaque contribution est examinée avec rigueur par les référents thématiques du réseau avant d’être, le cas échéant, retenue et publiée.'}
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#1E2430]">
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#04762D]"
                    aria-hidden="true"
                  />
                  <span>
                    Dépôt confidentiel : votre adresse e-mail n’est jamais
                    exposée publiquement.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#04762D]"
                    aria-hidden="true"
                  />
                  <span>
                    Examen éditorial et thématique structuré par les référents
                    des {data.domains.length} domaines.
                  </span>
                </li>
              </ul>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <a
                  href="/almanach"
                  onClick={(e) => handleLink(e, '/almanach')}
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-[#04762D] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#035D23]"
                >
                  Découvrir L’Almanach
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/almanach#soumettre"
                  onClick={(e) => handleLink(e, '/almanach#soumettre')}
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center whitespace-nowrap border border-slate-300 px-6 py-3 text-sm font-medium text-[#090C14] hover:border-[#090C14] hover:bg-slate-50"
                >
                  Déposer une proposition
                </a>
              </div>

              {latestProposal && (
                <a
                  href={`/almanach/${latestProposal.slug}`}
                  onClick={(e) =>
                    handleLink(e, `/almanach/${latestProposal.slug}`)
                  }
                  className="group mt-8 block border border-slate-200 bg-[#F7F8FA] p-5 transition-colors hover:border-[#04762D]/50 hover:bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5060]">
                    <span className="font-semibold uppercase tracking-wider text-[#04762D]">
                      Dernière contribution publiée · {latestProposal.category}
                    </span>
                    <span className="tabular-nums">
                      {latestProposal.authorLabel}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-[#090C14] transition-colors group-hover:text-[#04762D]">
                    {latestProposal.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#4A5060]">
                    {latestProposal.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#04762D] group-hover:underline">
                    Consulter la fiche proposition
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 6 — Actualités & Agenda (3-Tier Editorial Front-Page) */}
      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A5060]">
                Publications, agenda &amp; communiqués
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl">
                Actualités &amp; vie du réseau
              </h2>
            </div>
            <a
              href="/actualites"
              onClick={(e) => handleLink(e, '/actualites')}
              className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#074FA9] hover:underline underline-offset-4"
            >
              Toutes les publications
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12">
            {/* Lead Story (7 cols) */}
            {leadArticle && (
              <article className="group flex flex-col justify-between border border-slate-200 bg-white lg:col-span-7">
                <div>
                  <a
                    href={`/actualites/${leadArticle.slug}`}
                    onClick={(e) =>
                      handleLink(e, `/actualites/${leadArticle.slug}`)
                    }
                    aria-label={leadArticle.title}
                    className="block"
                  >
                    <EditorialImage
                      src={leadArticle.imageUrl}
                      alt={leadArticle.imageAlt}
                      aspectClass="aspect-[16/10]"
                      zoomOnHover
                      className="border-0 border-b border-slate-200"
                    />
                  </a>
                  <div className="p-4 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
                      <span className="font-semibold text-[#C40406]">
                        {leadArticle.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={leadArticle.publishedAt}>
                        {formatFrenchDate(leadArticle.publishedAt)}
                      </time>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {calculateReadingTime(leadArticle.content)} min
                        </span>
                      </span>
                    </div>

                    <h3 className="mt-3 font-serif text-xl sm:text-2xl font-semibold leading-snug text-[#090C14] sm:text-[1.75rem]">
                      <a
                        href={`/actualites/${leadArticle.slug}`}
                        onClick={(e) =>
                          handleLink(e, `/actualites/${leadArticle.slug}`)
                        }
                        className="transition-colors hover:text-[#074FA9]"
                      >
                        {leadArticle.title}
                      </a>
                    </h3>

                    <p className="mt-3 text-sm leading-relaxed text-[#4A5060] sm:text-base">
                      {leadArticle.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 sm:px-8 sm:py-4">
                  <span className="text-xs text-[#4A5060] min-w-0">
                    Par{' '}
                    <strong className="font-medium text-[#090C14]">
                      {data.authors.find((a) => a.id === leadArticle.authorId)
                        ?.name ?? 'La rédaction ALLIAGE'}
                    </strong>
                  </span>
                  <a
                    href={`/actualites/${leadArticle.slug}`}
                    onClick={(e) =>
                      handleLink(e, `/actualites/${leadArticle.slug}`)
                    }
                    className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 text-xs font-semibold text-[#074FA9] hover:underline whitespace-nowrap"
                  >
                    Lire l’article
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            )}

            {/* Secondary Dispatches + Events & Press Column (5 cols) */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {secondaryArticles.length > 0 && (
                <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
                  {secondaryArticles.map((article) => (
                    <article
                      key={article.id}
                      className="group flex gap-3.5 p-4 transition-colors hover:bg-[#F7F8FA] sm:gap-4 sm:p-5"
                    >
                      <a
                        href={`/actualites/${article.slug}`}
                        onClick={(e) =>
                          handleLink(e, `/actualites/${article.slug}`)
                        }
                        aria-label={article.title}
                        className="block h-20 w-20 sm:w-24 shrink-0 overflow-hidden border border-slate-200 bg-[#EFF2F6]"
                      >
                        <img
                          src={article.imageUrl}
                          alt={article.imageAlt}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </a>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#4A5060]">
                          <span className="font-semibold text-[#C40406]">
                            {article.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={article.publishedAt}>
                            {formatFrenchDate(article.publishedAt)}
                          </time>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {calculateReadingTime(article.content)} min
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-serif text-base font-semibold leading-snug text-[#090C14]">
                          <a
                            href={`/actualites/${article.slug}`}
                            onClick={(e) =>
                              handleLink(e, `/actualites/${article.slug}`)
                            }
                            className="transition-colors hover:text-[#074FA9]"
                          >
                            {article.title}
                          </a>
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Agenda & Espace Presse Card */}
              <div className="flex flex-1 flex-col justify-between border border-slate-200 bg-white p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#074FA9]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Agenda &amp; Communiqués</span>
                    </span>
                    <a
                      href="/evenements"
                      onClick={(e) => handleLink(e, '/evenements')}
                      className="text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
                    >
                      Tout l’agenda
                    </a>
                  </div>

                  <ul className="mt-4 divide-y divide-slate-100">
                    {featuredEvents.map((evt) => (
                      <li key={evt.id} className="py-3 first:pt-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#4A5060]">
                          <span className="font-semibold text-[#04762D]">
                            {evt.isPast ? 'Événement passé' : 'À venir'} ·{' '}
                            {evt.type}
                          </span>
                          <span className="tabular-nums">
                            {evt.displayDate}
                          </span>
                        </div>
                        <a
                          href={`/evenements/${evt.slug}`}
                          onClick={(e) =>
                            handleLink(e, `/evenements/${evt.slug}`)
                          }
                          className="mt-1 block font-serif text-sm font-semibold text-[#090C14] hover:text-[#074FA9]"
                        >
                          {evt.title}
                        </a>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#4A5060]">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{evt.location}</span>
                        </p>
                      </li>
                    ))}
                    {latestPressRelease && (
                      <li className="pt-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#4A5060]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#074FA9]">
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            <span>{latestPressRelease.category}</span>
                          </span>
                          <span className="tabular-nums">
                            {latestPressRelease.date}
                          </span>
                        </div>
                        <a
                          href="/espace-presse"
                          onClick={(e) => handleLink(e, '/espace-presse')}
                          className="mt-1 block font-serif text-sm font-semibold text-[#090C14] hover:text-[#074FA9]"
                        >
                          {latestPressRelease.title}
                        </a>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                  <a
                    href="/espace-presse"
                    onClick={(e) => handleLink(e, '/espace-presse')}
                    className="font-medium text-[#4A5060] hover:text-[#074FA9]"
                  >
                    Espace presse
                  </a>
                  <a
                    href="/evenements"
                    onClick={(e) => handleLink(e, '/evenements')}
                    className="inline-flex items-center gap-1 font-semibold text-[#074FA9] hover:underline"
                  >
                    Calendrier complet
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7 — Le réseau ALLIAGE (Interactive Filter + Studio Profile Cards) */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4A5060]">
                <Users className="h-3.5 w-3.5 text-[#074FA9]" aria-hidden="true" />
                <span>
                  Gouvernance &amp; fondateurs · {data.members.length} profils
                </span>
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl">
                Le réseau ALLIAGE
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
              <div
                className="-mx-4 px-4 flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 sm:mx-0 sm:px-0 sm:flex-wrap"
                role="group"
                aria-label="Filtrer la sélection du réseau"
              >
                {NETWORK_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setNetworkFilter(tab.id)}
                    aria-pressed={networkFilter === tab.id}
                    className={`min-h-[44px] sm:min-h-[38px] shrink-0 snap-start whitespace-nowrap border px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs font-medium transition-colors ${
                      networkFilter === tab.id
                        ? 'border-[#074FA9] bg-[#074FA9] text-white'
                        : 'border-slate-200 bg-[#F7F8FA] text-[#4A5060] hover:border-slate-300 hover:text-[#090C14]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <a
                href="/le-reseau"
                onClick={(e) => handleLink(e, '/le-reseau')}
                className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#074FA9] hover:underline underline-offset-4"
              >
                Annuaire complet ({data.members.length})
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {showcasedMembers.map((member) => {
              const domainName =
                data.domains.find((d) => d.id === member.domainId)?.name ?? '';
              return (
                <a
                  key={member.id}
                  href={`/le-reseau/${member.slug}`}
                  onClick={(e) => handleLink(e, `/le-reseau/${member.slug}`)}
                  className="group flex flex-col justify-between overflow-hidden border border-slate-200 bg-white transition-colors hover:border-[#074FA9]"
                >
                  <div>
                    <MemberCardHeader
                      member={member}
                      domainName={domainName}
                    />
                    <div className="p-4 sm:p-6">
                      <h3 className="font-serif text-lg font-semibold text-[#090C14] transition-colors group-hover:text-[#074FA9]">
                        {member.fullName}
                      </h3>
                      <p className="mt-1.5 inline-flex items-start gap-1.5 text-xs font-medium text-[#04762D]">
                        <Briefcase
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{member.title}</span>
                      </p>
                      <p className="mt-2.5 sm:mt-3 text-sm leading-relaxed text-[#4A5060]">
                        {member.shortBio}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-[#F7F8FA] px-4 sm:px-6 py-3">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-[#4A5060]">
                      <Compass
                        className="h-3.5 w-3.5 shrink-0 text-[#058F37]"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {member.expertise.slice(0, 2).join(' · ')}
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#074FA9] group-hover:underline">
                      Profil
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 8 — Rejoindre ALLIAGE */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#090C14] text-white">
        <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
          <span className="bg-[#058F37]" />
          <span className="bg-[#E10407]" />
          <span className="bg-[#074FA9]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
                Engagement collectif
              </p>
              <h2 className="mt-3 font-serif text-2xl font-semibold tracking-wide text-white sm:text-3xl lg:text-4xl">
                {ctaSec?.heading ||
                  'Rejoindre ALLIAGE, c’est contribuer à un projet de travail concret.'}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                {ctaSec?.body ||
                  'Intégrer le réseau ne revient pas à s’inscrire à une simple infolettre : c’est mettre votre expertise, votre expérience et votre disponibilité au service d’initiatives utiles entre le Maroc et la France.'}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <a
                href="/rejoindre"
                onClick={(e) => handleLink(e, '/rejoindre')}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-white px-6 py-3.5 text-sm font-semibold text-[#090C14] transition-colors hover:bg-slate-100"
              >
                Rejoindre ALLIAGE
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/contact"
                onClick={(e) => handleLink(e, '/contact')}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center whitespace-nowrap border border-white/25 bg-white/5 px-5 py-3.5 text-sm font-medium text-white transition-colors hover:border-white/50 hover:bg-white/10"
              >
                Contacter le secrétariat
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9 — Infolettre & Veille éditoriale */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-7 border border-slate-200 bg-[#F7F8FA] p-5 sm:p-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Infolettre éditoriale</span>
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#090C14] sm:text-3xl">
                {newsletterSec?.heading || 'Restez connectés à ALLIAGE.'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
                {newsletterSec?.body ||
                  'Recevez nos publications éditoriales, les annonces de L’Almanach et le calendrier de nos rencontres institutionnelles entre Rabat et Paris.'}
              </p>
              <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#04762D]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Conformité RGPD &amp; Loi 09-08 — désinscription en un clic.
                </span>
              </p>
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              className="space-y-4 lg:col-span-6"
              noValidate
            >
              <div className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="newsletter-email" className="sr-only">
                  Adresse e-mail
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre.nom@exemple.fr"
                  required
                  className="min-h-[46px] flex-1 border border-slate-300 bg-white px-4 py-2.5 text-base sm:text-sm text-[#090C14] placeholder:text-slate-400 focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] shrink-0 whitespace-nowrap bg-[#074FA9] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#053B80] disabled:opacity-60"
                >
                  {submitting ? 'Enregistrement...' : 'S’abonner'}
                </button>
              </div>

              <label className="flex min-h-[44px] py-1 cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#4A5060]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 sm:h-4 sm:w-4 shrink-0 accent-[#074FA9]"
                />
                <span>
                  J’accepte que mon adresse e-mail soit utilisée par ALLIAGE pour
                  m’adresser ses lettres d’information, conformément au RGPD et à
                  la loi marocaine 09-08.
                </span>
              </label>

              {newsletterError && (
                <p role="alert" className="text-xs font-medium text-[#C40406]">
                  {newsletterError}
                </p>
              )}
              {newsletterSuccess && (
                <p role="status" className="text-xs font-medium text-[#04762D]">
                  {newsletterSuccess}
                </p>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
