import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  MapPin,
  Search,
  UserCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DomainIcon,
  MemberCardHeader,
  MemberDetailPortrait,
  MemberRoleIcon,
} from '../components/MemberVisuals';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { formatFrenchDate } from '../i18n/locale';
import { normalizeSearchText } from '../shared/search';
import type { MemberCategory, PublicBootstrapData } from '../shared/types';

interface NetworkPageProps {
  data: PublicBootstrapData;
  memberSlug?: string;
  onNavigate: (to: string) => void;
}

const CATEGORIES: ('Tous' | MemberCategory)[] = [
  'Tous',
  "Président d'honneur",
  'Fondateur',
  'Membre actif',
  'Membre contributeur',
];

export function NetworkPage({
  data,
  memberSlug,
  onNavigate,
}: NetworkPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    'Tous' | MemberCategory
  >('Tous');
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [selectedExpertise, setSelectedExpertise] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const allExpertises = useMemo(() => {
    const set = new Set<string>();
    for (const m of data.members) {
      for (const exp of m.expertise) set.add(exp);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [data.members]);

  if (memberSlug) {
    const member = data.members.find((m) => m.slug === memberSlug);
    if (!member) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#090C14]">
            Profil introuvable
          </h1>
          <p className="mt-3 text-sm text-[#4A5060]">
            Ce profil ne figure pas dans l’annuaire public d’ALLIAGE.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/le-reseau')}
            className="mt-6 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#053B80]"
          >
            Retour à l’annuaire du réseau
          </button>
        </div>
      );
    }

    const domain = data.domains.find((d) => d.id === member.domainId);
    const memberArticles = data.articles.filter((a) => {
      const author = data.authors.find((au) => au.id === a.authorId);
      return (
        normalizeSearchText(author?.name || '') ===
        normalizeSearchText(member.fullName)
      );
    });

    const profileUrl = `${window.location.origin}/le-reseau/${member.slug}`;
    const schemas: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: member.fullName,
        jobTitle: member.title,
        description: member.shortBio,
        url: profileUrl,
        memberOf: {
          '@type': 'Organization',
          name: data.siteSettings.brandName,
        },
        knowsAbout: member.expertise,
      },
      {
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
            name: 'Le Réseau',
            item: `${window.location.origin}/le-reseau`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: member.fullName,
            item: profileUrl,
          },
        ],
      },
    ];

    const memberIndex = data.members.findIndex((m) => m.id === member.id);
    const prevMember = memberIndex > 0 ? data.members[memberIndex - 1] : null;
    const nextMember =
      memberIndex >= 0 && memberIndex < data.members.length - 1
        ? data.members[memberIndex + 1]
        : null;

    return (
      <div className="bg-white">
        <SeoHead
          title={`${member.fullName} — Le Réseau ALLIAGE`}
          description={member.shortBio}
          canonicalPath={`/le-reseau/${member.slug}`}
          ogImage={member.photoUrl}
          structuredData={schemas}
        />
        <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-14 lg:px-8">
          <a
            href="/le-reseau"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/le-reseau');
            }}
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retour à l’annuaire du réseau
          </a>

          <div className="mt-5 sm:mt-6 grid grid-cols-1 gap-6 sm:gap-8 border-t border-slate-200 pt-6 sm:pt-10 md:grid-cols-12 md:gap-10">
            <div className="md:col-span-4">
              <MemberDetailPortrait member={member} />

              <dl className="mt-6 divide-y divide-slate-200 border border-slate-200 bg-[#F7F8FA] text-xs">
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="inline-flex items-center gap-2 text-[#4A5060]">
                    <MemberRoleIcon
                      category={member.category}
                      className="h-3.5 w-3.5 text-[#074FA9]"
                    />
                    <span>Catégorie</span>
                  </dt>
                  <dd className="font-medium text-[#090C14] text-right">
                    {member.category}
                  </dd>
                </div>
                {member.roleInAlliage && (
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <dt className="inline-flex items-center gap-2 text-[#4A5060]">
                      <UserCheck
                        className="h-3.5 w-3.5 text-[#074FA9]"
                        aria-hidden="true"
                      />
                      <span>Rôle ALLIAGE</span>
                    </dt>
                    <dd className="font-medium text-[#090C14] text-right">
                      {member.roleInAlliage}
                    </dd>
                  </div>
                )}
                {domain && (
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <dt className="inline-flex items-center gap-2 text-[#4A5060]">
                      <DomainIcon
                        domainId={domain.id}
                        className="h-3.5 w-3.5 text-[#04762D]"
                      />
                      <span>Domaine</span>
                    </dt>
                    <dd className="font-medium text-right">
                      <a
                        href={`/nos-actions?domaine=${domain.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/nos-actions?domaine=${domain.id}`);
                        }}
                        className="text-[#04762D] hover:underline"
                      >
                        {domain.name}
                      </a>
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="inline-flex items-center gap-2 text-[#4A5060]">
                    <MapPin
                      className="h-3.5 w-3.5 text-[#4A5060]"
                      aria-hidden="true"
                    />
                    <span>Ancrage</span>
                  </dt>
                  <dd className="font-medium text-[#090C14] text-right">
                    {member.city}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-8">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#074FA9]">
                <span className="inline-flex items-center gap-1.5">
                  <MemberRoleIcon
                    category={member.category}
                    className="h-3.5 w-3.5"
                  />
                  <span>{member.category}</span>
                </span>
                {domain && (
                  <span className="inline-flex items-center gap-1.5 text-[#04762D]">
                    <DomainIcon
                      domainId={domain.id}
                      className="h-3.5 w-3.5"
                    />
                    <span>{domain.name}</span>
                  </span>
                )}
                {member.city && (
                  <span className="inline-flex items-center gap-1 text-[#4A5060]">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{member.city}</span>
                  </span>
                )}
              </div>

              <h1 className="mt-3 flex flex-wrap items-center gap-2.5 font-serif text-3xl font-semibold text-[#090C14] sm:text-4xl">
                <span>{member.fullName}</span>
                {member.verified && (
                  <span
                    title="Membre vérifié ALLIAGE"
                    className="inline-flex items-center gap-1 border border-[#074FA9]/25 bg-[#074FA9]/5 px-2 py-0.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#074FA9]"
                  >
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vérifié</span>
                  </span>
                )}
              </h1>

              <p className="mt-2 inline-flex items-center gap-2 text-base font-medium text-[#04762D]">
                <Briefcase
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{member.title}</span>
              </p>

              <div className="mt-8 space-y-6 text-base leading-relaxed text-[#1E2430]">
                <section className="border border-slate-200 bg-white p-4 sm:p-6">
                  <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#090C14]">
                    <BookOpen
                      className="h-5 w-5 text-[#074FA9]"
                      aria-hidden="true"
                    />
                    <span>Parcours et contribution</span>
                  </h2>
                  <p className="mt-3 text-[#4A5060]">{member.fullBio}</p>
                </section>

                <section className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
                  <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#090C14]">
                    <Compass
                      className="h-5 w-5 text-[#058F37]"
                      aria-hidden="true"
                    />
                    <span>Domaines d’expertise</span>
                  </h2>
                  <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {member.expertise.map((exp) => (
                      <li
                        key={exp}
                        className="flex items-center gap-2.5 border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#090C14]"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#058F37]"
                          aria-hidden="true"
                        />
                        <span>{exp}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                {memberArticles.length > 0 && (
                  <section className="border border-slate-200 bg-white p-4 sm:p-6">
                    <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#090C14]">
                      <FileText
                        className="h-5 w-5 text-[#074FA9]"
                        aria-hidden="true"
                      />
                      <span>Publications dans ALLIAGE</span>
                    </h2>
                    <ul className="mt-4 space-y-3">
                      {memberArticles.map((art) => (
                        <li
                          key={art.id}
                          className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <a
                            href={`/actualites/${art.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/actualites/${art.slug}`);
                            }}
                            className="font-serif text-base font-medium text-[#090C14] hover:text-[#074FA9]"
                          >
                            {art.title}
                          </a>
                          <span className="shrink-0 text-xs text-[#4A5060] sm:ml-4">
                            {formatFrenchDate(art.publishedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <div className="border-t border-slate-200 pt-6">
                  <ShareButtons
                    url={profileUrl}
                    title={`${member.fullName} — ALLIAGE`}
                    label="Partager ce profil"
                    includeCopy
                  />
                </div>

                {(prevMember || nextMember) && (
                  <nav
                    aria-label="Navigation entre profils"
                    className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2"
                  >
                    {prevMember ? (
                      <a
                        href={`/le-reseau/${prevMember.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/le-reseau/${prevMember.slug}`);
                        }}
                        className="group flex min-h-[56px] items-center gap-3 border border-slate-200 bg-[#F7F8FA] p-4 transition-colors hover:border-[#074FA9] hover:bg-white"
                      >
                        <ArrowLeft
                          className="h-4 w-4 shrink-0 text-[#4A5060] group-hover:text-[#074FA9]"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-[11px] uppercase tracking-wider text-[#4A5060]">
                            Profil précédent
                          </span>
                          <span className="block truncate font-serif text-sm font-semibold text-[#090C14] group-hover:text-[#074FA9]">
                            {prevMember.fullName}
                          </span>
                        </div>
                      </a>
                    ) : (
                      <div className="hidden sm:block" />
                    )}
                    {nextMember && (
                      <a
                        href={`/le-reseau/${nextMember.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/le-reseau/${nextMember.slug}`);
                        }}
                        className="group flex min-h-[56px] items-center justify-between gap-3 border border-slate-200 bg-[#F7F8FA] p-4 text-right transition-colors hover:border-[#074FA9] hover:bg-white"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="block text-[11px] uppercase tracking-wider text-[#4A5060]">
                            Profil suivant
                          </span>
                          <span className="block truncate font-serif text-sm font-semibold text-[#090C14] group-hover:text-[#074FA9]">
                            {nextMember.fullName}
                          </span>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#4A5060] group-hover:text-[#074FA9]"
                          aria-hidden="true"
                        />
                      </a>
                    )}
                  </nav>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const qNorm = normalizeSearchText(searchQuery);
  const filteredMembers = data.members.filter((m) => {
    if (selectedCategory !== 'Tous' && m.category !== selectedCategory) {
      return false;
    }
    if (selectedDomain !== 'all' && m.domainId !== selectedDomain) {
      return false;
    }
    if (
      selectedExpertise !== 'all' &&
      !m.expertise.includes(selectedExpertise)
    ) {
      return false;
    }
    if (!qNorm) return true;
    return normalizeSearchText(
      `${m.fullName} ${m.title} ${m.city} ${m.shortBio} ${m.expertise.join(' ')}`
    ).includes(qNorm);
  });

  const networkPage = data.pages.find(
    (p) => p.id === 'page-reseau' || p.slug === '/le-reseau'
  );
  const networkEyebrow = networkPage?.sections.find((s) => s.id === 'eyebrow');

  return (
    <div className="bg-white">
      <SeoHead
        title={networkPage?.seoTitle || 'Le Réseau — ALLIAGE | Fondateurs et membres'}
        description={
          networkPage?.seoDescription ||
          'Découvrez les membres fondateurs et les contributeurs du réseau franco-marocain ALLIAGE.'
        }
        canonicalPath="/le-reseau"
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
            {networkEyebrow?.heading || 'Annuaire officiel'}
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {networkPage?.title || 'Le Réseau ALLIAGE'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#4A5060]">
            {networkPage?.subtitle ||
              'Une gouvernance collective réunissant des profils complémentaires de la société civile entre la France et le Maroc, autour d’une ambition partagée de dialogue et de réalisations concrètes.'}
          </p>
        </div>
      </section>

      {/* Filters & Search */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:py-5 sm:px-6 lg:px-8 space-y-3 sm:space-y-4">
          <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="-mx-4 px-4 flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 md:mx-0 md:px-0 md:flex-wrap"
              role="group"
              aria-label="Filtrer par catégorie de membre"
            >
              {CATEGORIES.filter(
                (cat) =>
                  cat === 'Tous' || data.members.some((m) => m.category === cat)
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 snap-start border ${
                    selectedCategory === cat
                      ? 'border-[#074FA9] bg-[#074FA9] text-white'
                      : 'border-slate-200 bg-white text-[#4A5060] hover:text-[#090C14]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <div className="relative sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="filter-member-search" className="sr-only">
                  Rechercher un membre
                </label>
                <input
                  id="filter-member-search"
                  type="search"
                  placeholder="Nom, ville, expertise..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-[44px] sm:min-h-[40px] w-full border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-base sm:text-xs text-[#090C14] focus:border-[#074FA9] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
                <div className="min-w-0">
                  <label htmlFor="filter-domain" className="sr-only">
                    Domaine d’activité
                  </label>
                  <select
                    id="filter-domain"
                    value={selectedDomain}
                    onChange={(e) => setSelectedDomain(e.target.value)}
                    className="min-h-[44px] sm:min-h-[40px] w-full sm:w-auto border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-base sm:text-xs text-[#090C14] focus:border-[#074FA9] focus:outline-none"
                  >
                    <option value="all">Tous les domaines</option>
                    {data.domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label htmlFor="filter-expertise" className="sr-only">
                    Expertise
                  </label>
                  <select
                    id="filter-expertise"
                    value={selectedExpertise}
                    onChange={(e) => setSelectedExpertise(e.target.value)}
                    className="min-h-[44px] sm:min-h-[40px] w-full sm:w-auto border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-base sm:text-xs text-[#090C14] focus:border-[#074FA9] focus:outline-none"
                  >
                    <option value="all">Toutes expertises</option>
                    {allExpertises.map((exp) => (
                      <option key={exp} value={exp}>
                        {exp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#4A5060] tabular-nums">
            {filteredMembers.length} profil{filteredMembers.length > 1 ? 's' : ''}{' '}
            affiché{filteredMembers.length > 1 ? 's' : ''} sur {data.members.length}
          </p>
        </div>
      </section>

      {/* Members Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        {filteredMembers.length === 0 ? (
          <div className="border border-slate-200 bg-[#F7F8FA] p-6 sm:p-10 text-center">
            <p className="font-serif text-lg text-[#090C14]">
              Aucun membre ne correspond aux critères sélectionnés.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Tous');
                setSelectedDomain('all');
                setSelectedExpertise('all');
                setSearchQuery('');
              }}
              className="mt-4 min-h-[44px] sm:min-h-[40px] border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member) => {
              const domainName =
                data.domains.find((d) => d.id === member.domainId)?.name ?? '';
              return (
                <article
                  key={member.id}
                  className="group flex flex-col justify-between overflow-hidden border border-slate-200 bg-white transition-colors hover:border-[#074FA9]"
                >
                  <div>
                    <MemberCardHeader
                      member={member}
                      domainName={domainName}
                    />

                    <div className="p-4 sm:p-6">
                      <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#090C14]">
                        <a
                          href={`/le-reseau/${member.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/le-reseau/${member.slug}`);
                          }}
                          className="transition-colors hover:text-[#074FA9]"
                        >
                          {member.fullName}
                        </a>
                      </h2>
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

                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-[#F7F8FA] px-4 sm:px-6 py-3 sm:py-3.5">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-[#4A5060]">
                      <Compass
                        className="h-3.5 w-3.5 shrink-0 text-[#058F37]"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {member.expertise.slice(0, 2).join(' · ')}
                      </span>
                    </span>
                    <a
                      href={`/le-reseau/${member.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/le-reseau/${member.slug}`);
                      }}
                      className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1 text-xs font-semibold text-[#074FA9] hover:underline"
                    >
                      Profil
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
