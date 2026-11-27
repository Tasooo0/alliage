import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage';
import { FloatingShareToolbar } from '../components/FloatingShareToolbar';
import { MarkdownArticleBody } from '../components/MarkdownArticleBody';
import { ReadingProgressBar } from '../components/ReadingProgressBar';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { formatFrenchDate } from '../i18n/locale';
import { normalizeSearchText } from '../shared/search';
import type { EditorialCategory, PublicBootstrapData } from '../shared/types';
import {
  calculateReadingTime,
  extractTableOfContents,
} from '../shared/validation';

interface NewsPageProps {
  data: PublicBootstrapData;
  articleSlug?: string;
  hasBottomBanner?: boolean;
  onNavigate: (to: string) => void;
}

const PAGE_SIZE = 6;

export function NewsPage({
  data,
  articleSlug,
  hasBottomBanner = false,
  onNavigate,
}: NewsPageProps) {
  const articleContentRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'Toutes' | EditorialCategory | (string & {})
  >('Toutes');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = normalizeSearchText(search);
    return data.articles.filter((a) => {
      if (selectedCategory !== 'Toutes' && a.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = normalizeSearchText(
          `${a.title} ${a.subtitle || ''} ${a.category} ${a.location || ''} ${(a.tags || []).join(' ')} ${a.excerpt} ${a.content}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.articles, search, selectedCategory]);

  if (articleSlug) {
    const article = data.articles.find((a) => a.slug === articleSlug);
    if (!article) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#090C14]">
            Publication introuvable
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('/actualites')}
            className="mt-6 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#053B80]"
          >
            Retour aux actualités
          </button>
        </div>
      );
    }

    const author = data.authors.find((au) => au.id === article.authorId);
    const readingTime = calculateReadingTime(article.content);
    const toc = extractTableOfContents(article.content);
    const shareUrl = `${window.location.origin}/actualites/${article.slug}`;
    const similar = data.articles
      .filter((a) => a.id !== article.id)
      .sort((a, b) =>
        a.category === article.category
          ? -1
          : b.category === article.category
          ? 1
          : 0
      )
      .slice(0, 2);

    const articleSchema = [
      {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: article.title,
        description: article.seoDescription || article.excerpt,
        image: article.imageUrl,
        datePublished: article.publishedAt,
        author: {
          '@type': 'Person',
          name: author?.name || 'La rédaction ALLIAGE',
        },
        publisher: {
          '@type': 'Organization',
          name: data.siteSettings.brandName,
        },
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
            name: 'Actualités',
            item: `${window.location.origin}/actualites`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title,
            item: shareUrl,
          },
        ],
      },
    ];

    return (
      <article className="bg-white">
        <ReadingProgressBar
          targetRef={articleContentRef}
          totalMinutes={readingTime}
        />
        <FloatingShareToolbar
          url={shareUrl}
          title={article.title}
          hasBottomBanner={hasBottomBanner}
        />
        <SeoHead
          title={article.seoTitle || `${article.title} — ALLIAGE`}
          description={article.seoDescription || article.excerpt}
          canonicalPath={article.canonicalUrl || `/actualites/${article.slug}`}
          ogType="article"
          ogImage={article.imageUrl}
          structuredData={articleSchema}
        />

        <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-12 lg:py-16">
          <a
            href="/actualites"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/actualites');
            }}
            className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retour aux actualités
          </a>

          {/* 1-5: Category, Title, Subtitle, Date, Location, Author, Reading Time */}
          <header className="mt-6 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
              <span className="font-semibold text-[#C40406]">
                {article.category}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt}>
                {formatFrenchDate(article.publishedAt)}
              </time>
              {article.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{article.location}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{author?.name || 'La rédaction ALLIAGE'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{readingTime} min de lecture</span>
            </div>

            <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-[#090C14] sm:text-4xl lg:text-[2.65rem]">
              {article.title}
            </h1>

            {article.subtitle && (
              <p className="mt-3 font-serif text-lg sm:text-xl italic text-[#074FA9]">
                {article.subtitle}
              </p>
            )}

            {/* 6: Short introduction */}
            <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#4A5060]">
              {article.excerpt}
            </p>

            {article.tags && article.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setSearch(tag);
                      setSelectedCategory('Toutes');
                      setPage(1);
                      onNavigate('/actualites');
                    }}
                    className="border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#4A5060] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-6 border-t border-slate-100 pt-4">
              <ShareButtons
                url={shareUrl}
                title={article.title}
                compact
                includeCopy={false}
              />
            </div>
          </header>

          <div ref={articleContentRef}>

          {/* 7: Main image */}
          <figure className="mt-8">
            <EditorialImage
              src={article.imageUrl}
              alt={article.imageAlt}
              aspectClass="aspect-[16/9]"
              priority
            />
            {article.imageCaption && (
              <figcaption className="border-x border-b border-slate-200 bg-[#F7F8FA] px-4 py-2.5 text-xs text-[#4A5060]">
                {article.imageCaption}
              </figcaption>
            )}
          </figure>

          {/* Automatic Table of Contents for long/structured articles */}
          {toc.length >= 2 && (
            <nav
              aria-label="Sommaire de l’article"
              className="mt-8 border border-slate-200 bg-[#F7F8FA] p-5 sm:p-6"
            >
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                Sommaire
              </p>
              <ol className="mt-3 space-y-1.5 text-sm">
                {toc.map((entry) => (
                  <li
                    key={entry.id}
                    className={
                      entry.level === 1
                        ? 'font-medium'
                        : entry.level === 2
                        ? 'pl-2'
                        : 'pl-5 text-xs'
                    }
                  >
                    <a
                      href={`#${entry.id}`}
                      className="text-[#090C14] hover:text-[#074FA9] hover:underline underline-offset-4"
                    >
                      {entry.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* 8: Article Content */}
          <div className="mt-10 max-w-2xl">
            <MarkdownArticleBody content={article.content} />
          </div>

          {/* 9: Sources */}
          {article.sources.length > 0 && (
            <section className="mt-12 border-t border-slate-200 pt-6 max-w-2xl">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                Sources et références
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-[#4A5060]">
                {article.sources.map((src, i) => (
                  <li key={i}>{src}</li>
                ))}
              </ul>
            </section>
          )}

          {/* 10: Author profile */}
          {author && (
            <section className="mt-10 border border-slate-200 bg-[#F7F8FA] p-6 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                À propos de l’auteur
              </p>
              <p className="mt-2 font-serif text-lg font-semibold text-[#090C14]">
                {author.name}
              </p>
              <p className="text-xs font-medium text-[#04762D]">
                {author.role}
              </p>
              <p className="mt-2 text-sm text-[#4A5060]">{author.bio}</p>
            </section>
          )}

          {/* 11: Share functionality */}
          <section className="mt-10 border-t border-slate-200 pt-6 max-w-2xl">
            <ShareButtons
              url={shareUrl}
              title={article.title}
              label="Partager cette publication"
              includeCopy
            />
          </section>
          </div>

          {/* 12: Similar articles */}
          {similar.length > 0 && (
            <section className="mt-14 border-t border-slate-200 pt-10">
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Publications similaires
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {similar.map((sim) => (
                  <a
                    key={sim.id}
                    href={`/actualites/${sim.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/actualites/${sim.slug}`);
                    }}
                    className="group flex flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300 hover:bg-[#F7F8FA]"
                  >
                    <EditorialImage
                      src={sim.imageUrl}
                      alt={sim.imageAlt || sim.title}
                      aspectClass="aspect-[16/9]"
                      zoomOnHover
                      className="border-0 border-b border-slate-200"
                    />
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
                          <span className="font-semibold text-[#C40406]">
                            {sim.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={sim.publishedAt}>
                            {formatFrenchDate(sim.publishedAt)}
                          </time>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {calculateReadingTime(sim.content)} min
                          </span>
                        </div>
                        <h3 className="mt-2.5 font-serif text-lg font-semibold leading-snug text-[#090C14] transition-colors group-hover:text-[#074FA9]">
                          {sim.title}
                        </h3>
                        {sim.excerpt && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#4A5060]">
                            {sim.excerpt}
                          </p>
                        )}
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#074FA9]">
                        Lire la publication
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    );
  }

  const featured =
    data.articles.find((a) => a.featured) || data.articles[0] || null;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const newsPage = data.pages.find(
    (p) => p.id === 'page-actualites' || p.slug === '/actualites'
  );
  const newsEyebrow = newsPage?.sections.find((s) => s.id === 'eyebrow');

  return (
    <div className="bg-white">
      <FloatingShareToolbar
        url={`${window.location.origin}/actualites`}
        title={newsPage?.title || 'Actualités & Publications — ALLIAGE'}
        hasBottomBanner={hasBottomBanner}
      />
      <SeoHead
        title={
          newsPage?.seoTitle ||
          'Actualités — ALLIAGE | Communiqués, tribunes et éditos'
        }
        description={
          newsPage?.seoDescription ||
          'Toutes les publications éditoriales d’ALLIAGE : actualités, communiqués officiels, tribunes, éditos, portraits et revues de presse.'
        }
        canonicalPath="/actualites"
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C40406]">
            {newsEyebrow?.heading || 'Plateforme éditoriale'}
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {newsPage?.title || 'Actualités & Publications'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#4A5060]">
            {newsPage?.subtitle ||
              'Communiqués institutionnels, analyses, portraits et temps forts du réseau franco-marocain ALLIAGE.'}
          </p>
        </div>
      </section>

      {/* Featured Article */}
      {featured && !search && selectedCategory === 'Toutes' && safePage === 1 && (
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-12 lg:px-8">
            <div className="grid grid-cols-1 items-stretch border border-slate-200 lg:grid-cols-12">
              <div className="lg:col-span-7 overflow-hidden bg-[#EFF2F6]">
                <img
                  src={featured.imageUrl}
                  alt={featured.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[220px] max-h-[420px] w-full object-cover lg:max-h-none"
                />
              </div>
              <div className="flex flex-col justify-between p-4 sm:p-8 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
                    <span className="font-semibold text-[#C40406]">
                      À la une · {featured.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={featured.publishedAt}>
                      {formatFrenchDate(featured.publishedAt)}
                    </time>
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-semibold leading-snug text-[#090C14] sm:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#4A5060]">
                    {featured.excerpt}
                  </p>
                </div>
                <div className="mt-8 space-y-4">
                  <a
                    href={`/actualites/${featured.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/actualites/${featured.slug}`);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#074FA9] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#053B80] transition-colors"
                  >
                    Lire la publication
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <div className="border-t border-slate-100 pt-3">
                    <ShareButtons
                      url={`${window.location.origin}/actualites/${featured.slug}`}
                      title={featured.title}
                      compact
                      includeCopy={false}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filters & Search */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Filtrer par catégorie éditoriale"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Toutes');
                  setPage(1);
                }}
                className={`min-h-[40px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === 'Toutes'
                    ? 'border-[#074FA9] bg-[#074FA9] text-white'
                    : 'border-slate-200 bg-white text-[#4A5060] hover:text-[#090C14]'
                }`}
              >
                Toutes
              </button>
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setPage(1);
                  }}
                  className={`min-h-[40px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === cat.name
                      ? 'border-[#074FA9] bg-[#074FA9] text-white'
                      : 'border-slate-200 bg-white text-[#4A5060] hover:text-[#090C14]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <label htmlFor="news-search" className="sr-only">
                Rechercher un article
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="news-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher une publication..."
                className="min-h-[42px] w-full border border-slate-300 bg-white pl-9 pr-3 text-sm text-[#090C14] placeholder:text-slate-400 focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Listing */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        {paginated.length === 0 ? (
          <div className="border border-slate-200 bg-[#F7F8FA] p-10 text-center">
            <p className="font-serif text-lg text-[#090C14]">
              Aucune publication ne correspond à votre recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('Toutes');
              }}
              className="mt-4 min-h-[40px] border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50"
            >
              Réinitialiser
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {paginated.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300"
              >
                <EditorialImage
                  src={article.imageUrl}
                  alt={article.imageAlt}
                  aspectClass="aspect-[4/3]"
                  zoomOnHover
                />
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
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
                    <h2 className="mt-3 font-serif text-xl font-semibold leading-snug text-[#090C14]">
                      <a
                        href={`/actualites/${article.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/actualites/${article.slug}`);
                        }}
                        className="hover:text-[#074FA9] transition-colors"
                      >
                        {article.title}
                      </a>
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
                      {article.excerpt}
                    </p>
                  </div>
                  <div className="mt-6 border-t border-slate-100 pt-4 space-y-3">
                    <a
                      href={`/actualites/${article.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/actualites/${article.slug}`);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#074FA9] hover:underline"
                    >
                      Lire l’article
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <ShareButtons
                      url={`${window.location.origin}/actualites/${article.slug}`}
                      title={article.title}
                      compact
                      includeCopy={false}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Pagination des actualités"
            className="mt-12 flex items-center justify-center gap-2"
          >
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                aria-current={p === safePage ? 'page' : undefined}
                className={`h-10 w-10 border text-xs font-medium tabular-nums ${
                  p === safePage
                    ? 'border-[#074FA9] bg-[#074FA9] text-white'
                    : 'border-slate-200 bg-white text-[#090C14] hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
          </nav>
        )}
      </section>
    </div>
  );
}
