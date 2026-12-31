import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage';
import { FloatingShareToolbar } from '../components/FloatingShareToolbar';
import { ReadingProgressBar } from '../components/ReadingProgressBar';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { normalizeSearchText } from '../shared/search';
import type { ActionDomainId, PublicBootstrapData } from '../shared/types';
import { calculateReadingTime } from '../shared/validation';

interface ActionsPageProps {
  data: PublicBootstrapData;
  actionSlug?: string;
  initialDomain?: string;
  hasBottomBanner?: boolean;
  onNavigate: (to: string) => void;
}

export function ActionsPage({
  data,
  actionSlug,
  initialDomain,
  hasBottomBanner = false,
  onNavigate,
}: ActionsPageProps) {
  const actionContentRef = useRef<HTMLDivElement>(null);
  const [selectedDomain, setSelectedDomain] = useState<string>(
    initialDomain || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSelectedDomain(initialDomain || 'all');
  }, [initialDomain]);

  if (actionSlug) {
    const action = data.actions.find((a) => a.slug === actionSlug);
    if (!action) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#090C14]">
            Initiative introuvable
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('/nos-actions')}
            className="mt-6 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#053B80]"
          >
            Retour à Nos Actions
          </button>
        </div>
      );
    }

    const domain = data.domains.find((d) => d.id === action.domainId);
    const relatedArticles = data.articles.filter((art) =>
      action.relatedArticleSlugs.includes(art.slug)
    );

    const shareUrl = `${window.location.origin}/nos-actions/${action.slug}`;
    const readingTime = calculateReadingTime(
      `${action.summary} ${action.description} ${action.objectives.join(' ')} ${action.outcomes || ''}`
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
          name: 'Nos Actions',
          item: `${window.location.origin}/nos-actions`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: action.title,
          item: shareUrl,
        },
      ],
    };

    return (
      <div className="bg-white">
        <ReadingProgressBar
          targetRef={actionContentRef}
          totalMinutes={readingTime}
        />
        <FloatingShareToolbar
          url={shareUrl}
          title={action.title}
          hasBottomBanner={hasBottomBanner}
        />
        <SeoHead
          title={`${action.title} — Nos Actions | ALLIAGE`}
          description={action.summary}
          canonicalPath={`/nos-actions/${action.slug}`}
          ogImage={action.imageUrl}
          structuredData={breadcrumbSchema}
        />

        <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-14 lg:px-8">
          <a
            href="/nos-actions"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/nos-actions');
            }}
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retour à Nos Actions
          </a>

          <header className="mt-6 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
              {domain ? (
                <a
                  href={`/nos-actions?domaine=${domain.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/nos-actions?domaine=${domain.id}`);
                  }}
                  className="font-semibold text-[#04762D] hover:underline"
                >
                  {domain.name}
                </a>
              ) : (
                <span className="font-semibold text-[#04762D]">Action</span>
              )}
              <span aria-hidden="true">·</span>
              <span>{action.date}</span>
              <span aria-hidden="true">·</span>
              <span>{action.location}</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#090C14] sm:text-4xl">
              {action.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#4A5060]">
              {action.summary}
            </p>
            <div className="mt-6 border-t border-slate-100 pt-4">
              <ShareButtons
                url={shareUrl}
                title={action.title}
                compact
                includeCopy={false}
              />
            </div>
          </header>

          <div ref={actionContentRef}>
            <div className="mt-8">
              <EditorialImage
                src={action.imageUrl}
                alt={action.imageAlt}
                aspectClass="aspect-[16/9]"
                priority
              />
            </div>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-8 space-y-8">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                    Présentation de l’initiative
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-[#1E2430]">
                    {action.description}
                  </p>
                </div>

                {action.objectives.length > 0 && (
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                      Objectifs
                    </h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#1E2430]">
                      {action.objectives.map((obj, i) => (
                        <li key={i}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {action.outcomes && (
                  <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
                    <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                      Résultats et suites
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#1E2430]">
                      {action.outcomes}
                    </p>
                  </div>
                )}

                <section className="border-t border-slate-200 pt-6">
                  <ShareButtons
                    url={shareUrl}
                    title={action.title}
                    label="Partager cette action"
                    includeCopy
                  />
                </section>
              </div>

              <aside className="lg:col-span-4 space-y-6">
                <div className="border border-slate-200 bg-white p-4 sm:p-6">
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                    Fiche signalétique
                  </h2>
                  <dl className="mt-4 divide-y divide-slate-100 text-sm">
                    <div className="py-2.5">
                      <dt className="text-xs text-[#4A5060]">Date</dt>
                      <dd className="mt-0.5 font-medium text-[#090C14]">
                        {action.date}
                      </dd>
                    </div>
                    <div className="py-2.5">
                      <dt className="text-xs text-[#4A5060]">Lieu</dt>
                      <dd className="mt-0.5 font-medium text-[#090C14]">
                        {action.location}
                      </dd>
                    </div>
                    {action.participants.length > 0 && (
                      <div className="py-2.5">
                        <dt className="text-xs text-[#4A5060]">
                          Participants vérifiés
                        </dt>
                        <dd className="mt-1 space-y-1 text-xs text-[#090C14]">
                          {action.participants.map((p, i) => (
                            <div key={i}>{p}</div>
                          ))}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {relatedArticles.length > 0 && (
                  <div className="border border-slate-200 bg-white p-4 sm:p-6">
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                      Publications liées
                    </h2>
                    <ul className="mt-4 space-y-3.5">
                      {relatedArticles.map((art) => (
                        <li key={art.id}>
                          <a
                            href={`/actualites/${art.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/actualites/${art.slug}`);
                            }}
                            className="group flex items-start gap-3"
                          >
                            <div className="w-16 shrink-0">
                              <EditorialImage
                                src={art.imageUrl}
                                alt={art.imageAlt || art.title}
                                aspectClass="aspect-[4/3]"
                                zoomOnHover
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="block text-[11px] font-semibold text-[#C40406]">
                                {art.category}
                              </span>
                              <span className="mt-0.5 block text-sm font-medium leading-snug text-[#090C14] transition-colors group-hover:text-[#074FA9] group-hover:underline">
                                {art.title}
                              </span>
                            </div>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeDomainObj =
    selectedDomain === 'all'
      ? null
      : data.domains.find((d) => d.id === selectedDomain) || null;
  const effectiveDomain = activeDomainObj ? activeDomainObj.id : 'all';

  const qNorm = normalizeSearchText(searchQuery);
  const filteredActions = data.actions.filter((a) => {
    if (
      effectiveDomain !== 'all' &&
      a.domainId !== (effectiveDomain as ActionDomainId)
    ) {
      return false;
    }
    if (!qNorm) return true;
    return normalizeSearchText(
      `${a.title} ${a.location} ${a.summary} ${a.description}`
    ).includes(qNorm);
  });

  const handleDomainSelect = (domainId: string) => {
    setSelectedDomain(domainId);
    onNavigate(
      domainId === 'all' ? '/nos-actions' : `/nos-actions?domaine=${domainId}`
    );
  };

  const actionsPage = data.pages.find(
    (p) => p.id === 'page-actions' || p.slug === '/nos-actions'
  );
  const actionsEyebrow = actionsPage?.sections.find((s) => s.id === 'eyebrow');

  return (
    <div className="bg-white">
      <SeoHead
        title={
          activeDomainObj
            ? `${activeDomainObj.name} — Nos Actions | ALLIAGE`
            : actionsPage?.seoTitle ||
              'Nos Actions — ALLIAGE | Initiatives Maroc–France'
        }
        description={
          activeDomainObj
            ? activeDomainObj.description
            : actionsPage?.seoDescription ||
              'Découvrez les domaines d’action et les réalisations concrètes d’ALLIAGE entre la France et le Maroc.'
        }
        canonicalPath="/nos-actions"
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#04762D]">
            {actionsEyebrow?.heading || 'Impact et réalisations'}
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {actionsPage?.title || 'Nos Actions'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#4A5060]">
            {actionsPage?.subtitle ||
              'ALLIAGE déploie ses travaux autour des domaines officiels de coopération franco-marocaine. Retrouvez ici nos initiatives vérifiées et nos archives chronologiques.'}
          </p>
        </div>
      </section>

      {/* Filter bar by official domain + search */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="-mx-4 px-4 flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 lg:mx-0 lg:px-0 lg:flex-wrap"
              role="group"
              aria-label="Filtrer les actions par domaine"
            >
              <button
                type="button"
                onClick={() => handleDomainSelect('all')}
                className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 snap-start ${
                  effectiveDomain === 'all'
                    ? 'border-[#074FA9] bg-[#074FA9] text-white'
                    : 'border-slate-200 bg-white text-[#4A5060] hover:text-[#090C14]'
                }`}
              >
                Tous les domaines
              </button>
              {data.domains.map((domain) => (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => handleDomainSelect(domain.id)}
                  className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 snap-start ${
                    effectiveDomain === domain.id
                      ? 'border-[#074FA9] bg-[#074FA9] text-white'
                      : 'border-slate-200 bg-white text-[#4A5060] hover:text-[#090C14]'
                  }`}
                >
                  {domain.name}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72 shrink-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="actions-search" className="sr-only">
                Rechercher une action
              </label>
              <input
                id="actions-search"
                type="search"
                placeholder="Rechercher une initiative, un lieu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-[44px] sm:min-h-[40px] w-full border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-base sm:text-xs focus:border-[#074FA9] focus:outline-none"
              />
            </div>
          </div>

          {activeDomainObj && (
            <div className="flex flex-col gap-3 border border-slate-200 border-t-2 border-t-[#04762D] bg-[#F7F8FA] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#04762D]">
                  Domaine : {activeDomainObj.name}
                </p>
                <p className="mt-1 text-sm text-[#4A5060]">
                  {activeDomainObj.description}
                </p>
              </div>
              <span className="text-xs font-medium text-[#4A5060] shrink-0 tabular-nums">
                {filteredActions.length} initiative
                {filteredActions.length > 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Actions Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        {filteredActions.length === 0 ? (
          <div className="border border-slate-200 bg-[#F7F8FA] p-10 text-center">
            <p className="font-serif text-lg text-[#090C14]">
              Aucune initiative publiée ne correspond à ces critères pour le
              moment.
            </p>
            <p className="mt-2 text-sm text-[#4A5060]">
              Vous pouvez réinitialiser les filtres ou proposer une initiative
              dans ce domaine via L’Almanach.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {(selectedDomain !== 'all' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    handleDomainSelect('all');
                  }}
                  className="min-h-[44px] border border-slate-300 bg-white px-5 py-2.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                >
                  Voir toutes les actions
                </button>
              )}
              <a
                href="/almanach#soumettre"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/almanach#soumettre');
                }}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#04762D] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#035D23]"
              >
                Déposer une proposition
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredActions.map((action) => {
              const domainName =
                data.domains.find((d) => d.id === action.domainId)?.name ?? '';
              return (
                <article
                  key={action.id}
                  className="group flex flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300"
                >
                  <EditorialImage
                    src={action.imageUrl}
                    alt={action.imageAlt}
                    aspectClass="aspect-[4/3]"
                    zoomOnHover
                  />
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#4A5060]">
                        <span className="font-semibold text-[#04762D]">
                          {domainName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{action.date}</span>
                      </div>
                      <h2 className="mt-3 font-serif text-xl font-semibold text-[#090C14]">
                        <a
                          href={`/nos-actions/${action.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/nos-actions/${action.slug}`);
                          }}
                          className="hover:text-[#074FA9] transition-colors"
                        >
                          {action.title}
                        </a>
                      </h2>
                      <p className="mt-2 text-xs text-[#4A5060]">
                        {action.location}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
                        {action.summary}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-4">
                      <a
                        href={`/nos-actions/${action.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/nos-actions/${action.slug}`);
                        }}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-medium text-[#074FA9] hover:underline"
                      >
                        Voir le détail de l’action
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Chronological Archive */}
        <div className="mt-16 border-t border-slate-200 pt-12 sm:mt-20">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Archives chronologiques
          </h2>
          <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {data.actions.map((action) => (
              <div
                key={action.id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-6">
                  <span className="font-mono text-xs text-[#4A5060] tabular-nums sm:w-40 shrink-0">
                    {action.date}
                  </span>
                  <a
                    href={`/nos-actions/${action.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/nos-actions/${action.slug}`);
                    }}
                    className="font-serif text-base font-medium text-[#090C14] hover:text-[#074FA9]"
                  >
                    {action.title}
                  </a>
                </div>
                <span className="text-xs text-[#4A5060] shrink-0">
                  {action.location}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
