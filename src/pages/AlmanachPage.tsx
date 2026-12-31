import { ArrowLeft, ArrowRight, Lock, Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage';
import { FloatingShareToolbar } from '../components/FloatingShareToolbar';
import { ReadingProgressBar } from '../components/ReadingProgressBar';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { formatFrenchDate } from '../i18n/locale';
import { apiPost } from '../lib/api';
import { normalizeSearchText } from '../shared/search';
import type { PublicBootstrapData } from '../shared/types';
import {
  calculateReadingTime,
  validateProposalInput,
} from '../shared/validation';

interface AlmanachPageProps {
  data: PublicBootstrapData;
  proposalSlug?: string;
  hasBottomBanner?: boolean;
  onNavigate: (to: string) => void;
}

export function AlmanachPage({
  data,
  proposalSlug,
  hasBottomBanner = false,
  onNavigate,
}: AlmanachPageProps) {
  const proposalRef = useRef<HTMLDivElement>(null);
  const [filterCategory, setFilterCategory] = useState('Toutes');
  const [searchQuery, setSearchQuery] = useState('');

  const [firstName, setFirstName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(data.domains[0]?.name || 'Culture');
  const [description, setDescription] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [expectedImpact, setExpectedImpact] = useState('');
  const [consentPublicIdentity, setConsentPublicIdentity] = useState(true);
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(['Toutes']);
    for (const p of data.publishedProposals) set.add(p.category);
    return Array.from(set);
  }, [data.publishedProposals]);

  if (proposalSlug) {
    const proposal = data.publishedProposals.find(
      (p) => p.slug === proposalSlug
    );
    if (!proposal) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#090C14]">
            Proposition introuvable
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('/almanach')}
            className="mt-6 min-h-[44px] bg-[#04762D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#035D23]"
          >
            Retour à L’Almanach
          </button>
        </div>
      );
    }

    const shareUrl = `${window.location.origin}/almanach/${proposal.slug}`;
    const readingTime = calculateReadingTime(
      `${proposal.title} ${proposal.description} ${proposal.expectedImpact} ${(proposal.objectives || []).join(' ')}`
    );
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Accueil',
          item: window.location.origin,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'L’Almanach',
          item: `${window.location.origin}/almanach`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: proposal.title,
          item: shareUrl,
        },
      ],
    };

    return (
      <div className="bg-white">
        <ReadingProgressBar targetRef={proposalRef} totalMinutes={readingTime} />
        <FloatingShareToolbar
          url={shareUrl}
          title={proposal.title}
          hasBottomBanner={hasBottomBanner}
        />
        <SeoHead
          title={`${proposal.title} — L’Almanach ALLIAGE`}
          description={proposal.description.slice(0, 155)}
          canonicalPath={`/almanach/${proposal.slug}`}
          structuredData={breadcrumbSchema}
        />
        <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-14">
          <a
            href="/almanach"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/almanach');
            }}
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retour à L’Almanach
          </a>

          <header className="mt-6 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
              <span className="font-semibold text-[#04762D]">
                {proposal.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{proposal.authorLabel}</span>
              {proposal.publishedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <time dateTime={proposal.publishedAt}>
                    Publiée le {formatFrenchDate(proposal.publishedAt)}
                  </time>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{readingTime} min de lecture</span>
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-[#090C14] sm:text-4xl">
              {proposal.title}
            </h1>
            <div className="mt-6 border-t border-slate-100 pt-4">
              <ShareButtons
                url={shareUrl}
                title={proposal.title}
                compact
                includeCopy={false}
              />
            </div>
          </header>

          <div
            ref={proposalRef}
            className="mt-8 space-y-8 text-base leading-relaxed text-[#1E2430]"
          >
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Description de la proposition
              </h2>
              <p className="mt-3 text-[#4A5060]">{proposal.description}</p>
            </div>

            {proposal.objectives && proposal.objectives.length > 0 && (
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  Objectifs visés
                </h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#4A5060]">
                  {proposal.objectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Impact attendu
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5060]">
                {proposal.expectedImpact}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <ShareButtons
                url={shareUrl}
                title={proposal.title}
                label="Partager cette proposition"
                includeCopy
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const qNorm = normalizeSearchText(searchQuery);
  const filteredProposals = data.publishedProposals.filter((prop) => {
    if (filterCategory !== 'Toutes' && prop.category !== filterCategory) {
      return false;
    }
    if (!qNorm) return true;
    return normalizeSearchText(
      `${prop.title} ${prop.category} ${prop.authorLabel} ${prop.description}`
    ).includes(qNorm);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitMessage(null);

    const check = validateProposalInput({
      firstName,
      city,
      email,
      title,
      category,
      description,
      expectedImpact,
      consentPrivacy,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    const objectives = objectivesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setErrors({});
    setSubmitting(true);
    try {
      const res = await apiPost<{ ok: boolean; message: string }>(
        '/api/proposals',
        {
          firstName,
          city,
          email,
          title,
          category,
          description,
          expectedImpact,
          objectives,
          consentPublicIdentity,
          consentPrivacy,
          website_hp: honeypot,
        }
      );
      setSubmitMessage(res.message);
      setFirstName('');
      setCity('');
      setEmail('');
      setTitle('');
      setDescription('');
      setObjectivesText('');
      setExpectedImpact('');
      setConsentPrivacy(false);
    } catch (err: unknown) {
      if (typeof err === 'object' && err && 'errors' in err) {
        setErrors((err as { errors: Record<string, string> }).errors);
      } else {
        setSubmitError(
          typeof err === 'object' && err && 'error' in err
            ? String((err as { error: string }).error)
            : 'Erreur lors de l’envoi de votre proposition.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const almanachPage = data.pages.find(
    (p) => p.id === 'page-almanach' || p.slug === '/almanach'
  );
  const almanachEyebrow = almanachPage?.sections.find((s) => s.id === 'eyebrow');
  const defaultSteps = [
    {
      id: 'step-1',
      step: '01',
      title: 'Dépôt confidentiel',
      body: 'Vous formulez votre idée en précisant son domaine, sa description et son impact attendu. Votre adresse e-mail demeure strictement confidentielle.',
    },
    {
      id: 'step-2',
      step: '02',
      title: 'Instruction éditoriale',
      body: 'Les référents d’ALLIAGE vérifient la pertinence, le réalisme opérationnel et l’intérêt bilatéral de chaque contribution reçue.',
    },
    {
      id: 'step-3',
      step: '03',
      title: 'Sélection & charte',
      body: 'La soumission d’une proposition ne garantit pas sa publication : seules les contributions conformes à la charte sont retenues.',
    },
    {
      id: 'step-4',
      step: '04',
      title: 'Publication publique',
      body: 'Les propositions publiées sont mises en valeur dans L’Almanach avec votre prénom et votre ville si vous y avez consenti.',
    },
  ];
  const resolvedSteps = defaultSteps.map((def) => {
    const cms = almanachPage?.sections.find((s) => s.id === def.id);
    if (!cms) return def;
    const strippedTitle = cms.heading.replace(/^\d+\s*·\s*/, '').trim();
    return {
      ...def,
      title: strippedTitle || def.title,
      body: cms.body || def.body,
    };
  });

  return (
    <div className="bg-white">
      <SeoHead
        title={
          almanachPage?.seoTitle ||
          'L’Almanach — ALLIAGE | Propositions citoyennes Maroc–France'
        }
        description={
          almanachPage?.seoDescription ||
          'Déposez et consultez les propositions citoyennes destinées à renforcer la coopération entre le Maroc et la France au sein de L’Almanach d’ALLIAGE.'
        }
        canonicalPath="/almanach"
      />

      {/* 1. Introduction and purpose */}
      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#04762D]">
                {almanachEyebrow?.heading || 'Boîte à idées citoyenne'}
              </p>
              <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
                {almanachPage?.title ||
                  'L’Almanach — Faire émerger les idées, construire l’avenir.'}
              </h1>
              <p className="mt-3 sm:mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-[#4A5060]">
                {almanachPage?.subtitle ||
                  'L’Almanach est l’outil de recueil, d’examen et de valorisation des propositions issues de la société civile marocaine et française. Il prolonge le corpus fondateur de dix-huit propositions remis le 19 octobre 2026 au Palais Royal de Rabat.'}
              </p>
              <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#soumettre"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#04762D] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#035D23]"
                >
                  Déposer une proposition
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="lg:col-span-5">
              <EditorialImage
                src="/src/assets/images/almanach_editorial_desk_1794663505348.jpg"
                alt="Ouvrage de L’Almanach d’ALLIAGE"
                aspectClass="aspect-[4/3]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. How it works */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14 lg:px-8">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Comment fonctionne l’examen des propositions
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-px bg-slate-200 border border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
            {resolvedSteps.map((item) => (
              <div key={item.step} className="bg-white p-5 sm:p-6">
                <span className="font-mono text-xs text-[#04762D] tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-2 font-serif text-lg font-semibold text-[#090C14]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5060]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 & 4. Published Proposals + Submit Form */}
      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Published proposals */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#04762D]">
              Contributions retenues et publiées
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#090C14]">
              Propositions publiées
            </h2>

            {data.publishedProposals.length > 0 && (
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <label htmlFor="almanach-search" className="sr-only">
                    Rechercher dans L’Almanach
                  </label>
                  <input
                    id="almanach-search"
                    type="search"
                    placeholder="Rechercher une proposition..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="min-h-[44px] sm:min-h-[40px] w-full border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-base sm:text-xs focus:border-[#074FA9] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filtrer par domaine"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="min-h-[44px] sm:min-h-[40px] border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs focus:border-[#074FA9] focus:outline-none"
                >
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filteredProposals.length === 0 ? (
              <div className="mt-6 border border-slate-200 bg-[#F7F8FA] p-6 sm:p-8">
                <p className="text-sm text-[#4A5060]">
                  {data.publishedProposals.length === 0
                    ? 'Aucune proposition citoyenne supplémentaire n’est encore publiée. Soyez le premier à déposer une initiative constructive.'
                    : 'Aucune proposition publiée ne correspond à ce filtre.'}
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-4 sm:space-y-5">
                {filteredProposals.map((prop) => (
                  <article
                    key={prop.id}
                    className="border border-slate-200 bg-white p-4 sm:p-6 transition-colors hover:border-slate-300"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
                      <span className="font-semibold text-[#04762D]">
                        {prop.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{prop.authorLabel}</span>
                      {prop.publishedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatFrenchDate(prop.publishedAt)}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-2.5 sm:mt-3 font-serif text-lg sm:text-xl font-semibold text-[#090C14]">
                      <a
                        href={`/almanach/${prop.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/almanach/${prop.slug}`);
                        }}
                        className="hover:text-[#074FA9]"
                      >
                        {prop.title}
                      </a>
                    </h3>
                    <p className="mt-2 sm:mt-2.5 text-sm leading-relaxed text-[#4A5060]">
                      {prop.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <a
                        href={`/almanach/${prop.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/almanach/${prop.slug}`);
                        }}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-medium text-[#074FA9] hover:underline"
                      >
                        Consulter la fiche proposition
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Submission Form */}
          <div id="soumettre" className="lg:col-span-6 scroll-mt-24">
            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-8">
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Déposer une proposition
              </h2>
              <p className="mt-2 text-sm text-[#4A5060]">
                Le dépôt d’une proposition n’emporte pas publication
                automatique. Chaque texte est instruit par les administrateurs
                d’ALLIAGE.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prop-firstName"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Prénom *
                    </label>
                    <input
                      id="prop-firstName"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.firstName && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.firstName}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="prop-city"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Ville *
                    </label>
                    <input
                      id="prop-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Ex. Rabat, Paris, Lyon..."
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.city}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prop-email"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Adresse e-mail (strictement confidentielle) *
                  </label>
                  <input
                    id="prop-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#4A5060]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Jamais affichée publiquement ; utilisée uniquement pour le
                    suivi éditorial.
                  </p>
                  {errors.email && (
                    <p className="mt-1 text-xs text-[#C40406]">{errors.email}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prop-title"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Titre de la proposition *
                    </label>
                    <input
                      id="prop-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.title && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.title}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="prop-category"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Domaine concerné *
                    </label>
                    <select
                      id="prop-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:outline-none"
                    >
                      {data.domains.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prop-description"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Description détaillée *
                  </label>
                  <textarea
                    id="prop-description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-[#C40406]">
                      {errors.description}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prop-objectives"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Objectifs clés (optionnel, un par ligne)
                  </label>
                  <textarea
                    id="prop-objectives"
                    rows={2}
                    placeholder="Ex. Créer un programme de mentorat croisé&#10;Associer les collectivités locales"
                    value={objectivesText}
                    onChange={(e) => setObjectivesText(e.target.value)}
                    className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prop-impact"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Impact attendu pour la relation Maroc–France *
                  </label>
                  <textarea
                    id="prop-impact"
                    rows={3}
                    value={expectedImpact}
                    onChange={(e) => setExpectedImpact(e.target.value)}
                    className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  {errors.expectedImpact && (
                    <p className="mt-1 text-xs text-[#C40406]">
                      {errors.expectedImpact}
                    </p>
                  )}
                </div>

                <label className="flex min-h-[44px] py-1 items-start gap-2.5 text-xs text-[#090C14] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPublicIdentity}
                    onChange={(e) => setConsentPublicIdentity(e.target.checked)}
                    className="mt-0.5 h-5 w-5 sm:h-4 sm:w-4 shrink-0 accent-[#04762D]"
                  />
                  <span>
                    En cas de publication, j’accepte que mon prénom et ma ville
                    soient mentionnés (sinon la proposition paraîtra de manière
                    anonyme).
                  </span>
                </label>

                <label className="flex min-h-[44px] py-1 items-start gap-2.5 text-xs text-[#4A5060] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPrivacy}
                    onChange={(e) => setConsentPrivacy(e.target.checked)}
                    className="mt-0.5 h-5 w-5 sm:h-4 sm:w-4 shrink-0 accent-[#04762D]"
                  />
                  <span>
                    J’accepte la{' '}
                    <a
                      href="/politique-de-confidentialite"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/politique-de-confidentialite');
                      }}
                      className="underline text-[#090C14] hover:text-[#074FA9]"
                    >
                      politique de confidentialité
                    </a>{' '}
                    (RGPD et loi 09-08) pour le traitement de ma proposition. *
                  </span>
                </label>
                {errors.consentPrivacy && (
                  <p className="text-xs text-[#C40406]">
                    {errors.consentPrivacy}
                  </p>
                )}

                {submitError && (
                  <p role="alert" className="text-xs font-medium text-[#C40406]">
                    {submitError}
                  </p>
                )}
                {submitMessage && (
                  <div
                    role="status"
                    className="border border-[#058F37]/30 bg-white p-4 text-xs font-medium text-[#04762D]"
                  >
                    {submitMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] w-full bg-[#04762D] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#035D23] disabled:opacity-60"
                >
                  {submitting
                    ? 'Envoi en cours...'
                    : 'Soumettre la proposition à L’Almanach'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
