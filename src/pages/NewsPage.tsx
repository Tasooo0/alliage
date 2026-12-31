import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage';
import { FloatingShareToolbar } from '../components/FloatingShareToolbar';
import { MarkdownArticleBody } from '../components/MarkdownArticleBody';
import { ReadingProgressBar } from '../components/ReadingProgressBar';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { formatFrenchDate } from '../i18n/locale';
import { copyTextToClipboard } from '../lib/clipboard';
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
  const [textScale, setTextScale] = useState<'normal' | 'large'>('normal');
  const [tocOpen, setTocOpen] = useState(false);
  const [copiedTop, setCopiedTop] = useState(false);

  useEffect(() => {
    setTocOpen(false);
  }, [articleSlug]);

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

    const articleIndex = data.articles.findIndex((a) => a.slug === articleSlug);
    const prevArticle =
      articleIndex > 0 ? data.articles[articleIndex - 1] : null;
    const nextArticle =
      articleIndex >= 0 && articleIndex < data.articles.length - 1
        ? data.articles[articleIndex + 1]
        : null;
    const author = data.authors.find((au) => au.id === article.authorId);
    const authorName = author?.name || 'La rédaction ALLIAGE';
    const authorInitials = authorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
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

        <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-12 lg:py-16">
          {/* Mobile & Desktop Top Utility Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:border-0 sm:pb-0">
            <a
              href="/actualites"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/actualites');
              }}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Retour aux actualités</span>
            </a>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setTextScale((prev) => (prev === 'normal' ? 'large' : 'normal'))
                }
                aria-pressed={textScale === 'large'}
                aria-label={
                  textScale === 'large'
                    ? 'Réduire la taille du texte'
                    : 'Agrandir la taille du texte'
                }
                title={
                  textScale === 'large' ? 'Texte standard' : 'Texte agrandi'
                }
                className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border px-2.5 text-xs font-medium transition-colors ${
                  textScale === 'large'
                    ? 'border-[#074FA9] bg-[#074FA9] text-white'
                    : 'border-slate-200 bg-white text-[#090C14] hover:border-slate-400'
                }`}
              >
                <span className="font-serif text-[13px] leading-none">
                  {textScale === 'large' ? 'A+' : 'Aa'}
                </span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(shareUrl);
                  if (ok) {
                    setCopiedTop(true);
                    window.setTimeout(() => setCopiedTop(false), 2200);
                  }
                }}
                aria-label={
                  copiedTop ? 'Lien copié' : 'Copier le lien de l’article'
                }
                title={copiedTop ? 'Lien copié' : 'Copier le lien'}
                className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center border border-slate-200 bg-white text-[#090C14] transition-colors hover:border-slate-400"
              >
                {copiedTop ? (
                  <Check className="h-3.5 w-3.5 text-[#04762D]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* 1-5: Category, Title, Subtitle, Date, Location, Author, Reading Time */}
          <header className="mt-4 sm:mt-6 border-b border-slate-200 pb-6 sm:pb-8">
            <div className="space-y-1 text-xs text-[#4A5060]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-[#C40406]">
                  {article.category}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={article.publishedAt}>
                  {formatFrenchDate(article.publishedAt)}
                </time>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-medium text-[#090C14]">
                  {readingTime} min de lecture
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-[#4A5060]">
                <span>Par {authorName}</span>
                {article.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{article.location}</span>
                  </>
                )}
              </div>
            </div>

            <h1 className="mt-3.5 sm:mt-4 font-serif text-[1.75rem] font-semibold leading-[1.18] tracking-tight text-[#090C14] sm:text-4xl lg:text-[2.65rem]">
              {article.title}
            </h1>

            {article.subtitle && (
              <p className="mt-2.5 sm:mt-3 font-serif text-[1.0625rem] sm:text-xl italic leading-snug text-[#074FA9]">
                {article.subtitle}
              </p>
            )}

            {/* 6: Short introduction */}
            <p className="mt-4 sm:mt-5 text-[15.5px] sm:text-lg leading-[1.62] sm:leading-relaxed text-[#4A5060]">
              {article.excerpt}
            </p>

            {article.tags && article.tags.length > 0 && (
              <div className="-mx-4 px-4 mt-4 sm:mx-0 sm:px-0 sm:mt-5 flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 sm:flex-wrap">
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
                    className="inline-flex min-h-[44px] sm:min-h-[28px] shrink-0 snap-start items-center whitespace-nowrap border border-slate-200 bg-[#F7F8FA] px-3 sm:px-2.5 py-1.5 sm:py-1 text-[11px] font-medium text-[#4A5060] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 sm:mt-6 border-t border-slate-100 pt-3 sm:pt-4">
              <ShareButtons
                url={shareUrl}
                title={article.title}
                compact
                includeCopy={false}
              />
            </div>
          </header>

          <div ref={articleContentRef}>
            {/* 7: Main image — edge-to-edge bleed on mobile */}
            <div className="mt-6 sm:mt-8 -mx-4 sm:mx-0">
              <EditorialImage
                src={article.imageUrl}
                alt={article.imageAlt}
                aspectClass="aspect-[16/10] sm:aspect-[16/9]"
                priority
                className="border-x-0 sm:border-x"
              />
              {article.imageCaption && (
                <p className="border-b sm:border-x border-slate-200 bg-[#F7F8FA] px-4 py-2.5 text-xs leading-relaxed text-[#4A5060]">
                  {article.imageCaption}
                </p>
              )}
            </div>

            {/* Automatic Table of Contents — collapsible on mobile, always expanded on sm+ */}
            {toc.length >= 2 && (
              <nav
                aria-label="Sommaire de l’article"
                className="mt-6 sm:mt-8 border border-slate-200 border-t-2 border-t-[#074FA9] bg-[#F7F8FA] px-4 py-2 sm:p-6"
              >
                <button
                  type="button"
                  onClick={() => setTocOpen((o) => !o)}
                  aria-expanded={tocOpen}
                  className="flex min-h-[44px] w-full items-center justify-between text-left sm:hidden"
                >
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                    Sommaire ({toc.length} sections)
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#4A5060] transition-transform duration-200 ${
                      tocOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <p className="hidden sm:block text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                  Sommaire
                </p>
                <ol
                  className={`${
                    tocOpen ? 'block pb-2' : 'hidden'
                  } sm:block mt-1 sm:mt-3 space-y-1 text-sm`}
                >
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
                        onClick={() => setTocOpen(false)}
                        className="inline-flex min-h-[40px] sm:min-h-0 items-center py-0.5 text-[#090C14] hover:text-[#074FA9] hover:underline underline-offset-4"
                      >
                        {entry.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* 8: Article Content */}
            <div className="mt-7 sm:mt-10 max-w-2xl">
              <MarkdownArticleBody
                content={article.content}
                textScale={textScale}
              />
            </div>

            {/* 9: Sources */}
            {article.sources.length > 0 && (
              <section className="mt-10 sm:mt-12 border-t border-slate-200 pt-6 max-w-2xl">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                  Sources et références
                </h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[#4A5060] break-words [overflow-wrap:anywhere]">
                  {article.sources.map((src, i) => (
                    <li key={i}>{src}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* 10: Author profile */}
            {author && (
              <section className="mt-8 sm:mt-10 border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6 max-w-2xl">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#4A5060]">
                  À propos de l’auteur
                </p>
                <div className="mt-3 flex items-start gap-3.5">
                  <div
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center border border-slate-300 bg-white font-serif text-sm font-semibold text-[#074FA9]"
                  >
                    {authorInitials || 'AL'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-base sm:text-lg font-semibold text-[#090C14]">
                      {author.name}
                    </p>
                    <p className="text-xs font-medium text-[#04762D]">
                      {author.role}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A5060]">
                      {author.bio}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 11: Share functionality & Quick Back to Top */}
            <section className="mt-8 sm:mt-10 border-t border-slate-200 pt-6 max-w-2xl space-y-5">
              <ShareButtons
                url={shareUrl}
                title={article.title}
                label="Partager cette publication"
                includeCopy
              />
              <div className="flex justify-start sm:hidden">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-slate-200 bg-[#F7F8FA] px-4 py-2 text-xs font-medium text-[#090C14] transition-colors hover:border-[#074FA9] hover:text-[#074FA9]"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Haut de l’article
                </button>
              </div>
            </section>
          </div>

          {/* Adjacent article quick navigation (Prev / Next) */}
          {(prevArticle || nextArticle) && (
            <nav
              aria-label="Navigation entre publications"
              className="mt-10 grid grid-cols-1 gap-3 border-t border-slate-200 pt-8 sm:grid-cols-2"
            >
              {prevArticle ? (
                <a
                  href={`/actualites/${prevArticle.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/actualites/${prevArticle.slug}`);
                  }}
                  className="group flex min-h-[56px] flex-col justify-center border border-slate-200 bg-white p-3.5 transition-colors hover:border-[#074FA9] hover:bg-[#F7F8FA]"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    Publication précédente
                  </span>
                  <span className="mt-1 line-clamp-2 font-serif text-sm font-semibold text-[#090C14] group-hover:text-[#074FA9]">
                    {prevArticle.title}
                  </span>
                </a>
              ) : (
                <div className="hidden sm:block" />
              )}
              {nextArticle && (
                <a
                  href={`/actualites/${nextArticle.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/actualites/${nextArticle.slug}`);
                  }}
                  className="group flex min-h-[56px] flex-col justify-center border border-slate-200 bg-white p-3.5 sm:text-right transition-colors hover:border-[#074FA9] hover:bg-[#F7F8FA]"
                >
                  <span className="inline-flex sm:justify-end items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                    Publication suivante
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="mt-1 line-clamp-2 font-serif text-sm font-semibold text-[#090C14] group-hover:text-[#074FA9]">
                    {nextArticle.title}
                  </span>
                </a>
              )}
            </nav>
          )}

          {/* 12: Similar articles — compact horizontal editorial cards on mobile, 2-col cards on sm+ */}
          {similar.length > 0 && (
            <section className="mt-10 sm:mt-14 border-t border-slate-200 pt-8 sm:pt-10">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#090C14]">
                Publications similaires
              </h2>
              <div className="mt-5 sm:mt-6 grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2">
                {similar.map((sim) => (
                  <a
                    key={sim.id}
                    href={`/actualites/${sim.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/actualites/${sim.slug}`);
                    }}
                    className="group grid grid-cols-[112px_1fr] sm:flex sm:flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300 hover:bg-[#F7F8FA]"
                  >
                    <div className="relative h-full min-h-[112px] sm:h-auto sm:min-h-0 w-full overflow-hidden border-r sm:border-r-0 sm:border-b border-slate-200 bg-[#EFF2F6] sm:aspect-[16/9]">
                      <img
                        src={sim.imageUrl}
                        alt={sim.imageAlt || sim.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5 min-w-0">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#4A5060]">
                          <span className="font-semibold text-[#C40406]">
                            {sim.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={sim.publishedAt}>
                            {formatFrenchDate(sim.publishedAt)}
                          </time>
                          <span className="hidden sm:inline" aria-hidden="true">
                            ·
                          </span>
                          <span className="hidden sm:inline tabular-nums">
                            {calculateReadingTime(sim.content)} min
                          </span>
                        </div>
                        <h3 className="mt-1.5 sm:mt-2.5 line-clamp-3 sm:line-clamp-none font-serif text-[15px] sm:text-lg font-semibold leading-snug text-[#090C14] transition-colors group-hover:text-[#074FA9]">
                          {sim.title}
                        </h3>
                        {sim.excerpt && (
                          <p className="mt-2 hidden sm:line-clamp-2 text-xs leading-relaxed text-[#4A5060]">
                            {sim.excerpt}
                          </p>
                        )}
                      </div>
                      <span className="mt-2.5 sm:mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#074FA9]">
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
          <div className="mx-auto max-w-7xl px-4 py-0 sm:px-6 sm:py-12 lg:px-8">
            <div className="grid grid-cols-1 items-stretch -mx-4 sm:mx-0 border-y sm:border border-slate-200 lg:grid-cols-12">
              <a
                href={`/actualites/${featured.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/actualites/${featured.slug}`);
                }}
                aria-label={featured.title}
                className="block lg:col-span-7 overflow-hidden bg-[#EFF2F6] aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-full"
              >
                <img
                  src={featured.imageUrl}
                  alt={featured.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                />
              </a>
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
                  <h2 className="mt-3 sm:mt-4 font-serif text-[1.4rem] sm:text-3xl font-semibold leading-snug text-[#090C14]">
                    <a
                      href={`/actualites/${featured.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/actualites/${featured.slug}`);
                      }}
                      className="hover:text-[#074FA9] transition-colors"
                    >
                      {featured.title}
                    </a>
                  </h2>
                  <p className="mt-3 sm:mt-4 text-sm leading-relaxed text-[#4A5060] line-clamp-3 sm:line-clamp-none">
                    {featured.excerpt}
                  </p>
                </div>
                <div className="mt-5 sm:mt-8 space-y-3 sm:space-y-4">
                  <a
                    href={`/actualites/${featured.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/actualites/${featured.slug}`);
                    }}
                    className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 bg-[#074FA9] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#053B80] transition-colors"
                  >
                    Lire la publication
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <div className="border-t border-slate-100 pt-2.5 sm:pt-3">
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
              className="-mx-4 px-4 flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 lg:mx-0 lg:px-0 lg:flex-wrap"
              role="group"
              aria-label="Filtrer par catégorie éditoriale"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Toutes');
                  setPage(1);
                }}
                className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium border whitespace-nowrap shrink-0 snap-start transition-colors ${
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
                  className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium border whitespace-nowrap shrink-0 snap-start transition-colors ${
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
                className="min-h-[44px] w-full border border-slate-300 bg-white pl-9 pr-3 text-base sm:text-sm text-[#090C14] placeholder:text-slate-400 focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Listing */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5060]">
          <span className="tabular-nums font-medium">
            {filtered.length}{' '}
            {filtered.length > 1 ? 'publications' : 'publication'}
            {selectedCategory !== 'Toutes' ? ` · ${selectedCategory}` : ''}
          </span>
          {(search || selectedCategory !== 'Toutes') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('Toutes');
                setPage(1);
              }}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center text-xs font-medium text-[#074FA9] hover:underline"
            >
              Effacer les filtres
            </button>
          )}
        </div>

        {paginated.length === 0 ? (
          <div className="border border-slate-200 bg-[#F7F8FA] p-6 sm:p-10 text-center">
            <p className="font-serif text-lg text-[#090C14]">
              Aucune publication ne correspond à votre recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('Toutes');
              }}
              className="mt-4 min-h-[44px] sm:min-h-[40px] border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50"
            >
              Réinitialiser
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {paginated.map((article) => (
              <article
                key={article.id}
                className="group grid grid-cols-[108px_1fr] sm:flex sm:flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300"
              >
                <a
                  href={`/actualites/${article.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/actualites/${article.slug}`);
                  }}
                  aria-label={article.title}
                  className="relative block h-full min-h-[124px] sm:h-auto sm:min-h-0 w-full overflow-hidden border-r sm:border-r-0 sm:border-b border-slate-200 bg-[#EFF2F6] sm:aspect-[4/3]"
                >
                  {article.imageUrl ? (
                    <img
                      src={article.imageUrl}
                      alt={article.imageAlt || article.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#F7F8FA] p-3 text-center">
                      <span className="font-serif text-[11px] uppercase tracking-widest text-[#4A5060]">
                        ALLIAGE
                      </span>
                    </div>
                  )}
                </a>
                <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-6 min-w-0">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#4A5060]">
                      <span className="font-semibold text-[#C40406]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={article.publishedAt}>
                        {formatFrenchDate(article.publishedAt)}
                      </time>
                      <span className="hidden min-[400px]:inline" aria-hidden="true">
                        ·
                      </span>
                      <span className="hidden min-[400px]:inline tabular-nums">
                        {calculateReadingTime(article.content)} min
                      </span>
                    </div>
                    <h2 className="mt-1.5 sm:mt-3 line-clamp-3 sm:line-clamp-none font-serif text-[15px] sm:text-xl font-semibold leading-snug text-[#090C14]">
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
                    <p className="mt-2 sm:mt-3 hidden min-[420px]:line-clamp-2 sm:line-clamp-none text-xs sm:text-sm leading-relaxed text-[#4A5060]">
                      {article.excerpt}
                    </p>
                  </div>
                  <div className="mt-2.5 sm:mt-6 sm:border-t sm:border-slate-100 sm:pt-4 space-y-2 sm:space-y-3">
                    <a
                      href={`/actualites/${article.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/actualites/${article.slug}`);
                      }}
                      className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-medium text-[#074FA9] hover:underline"
                    >
                      Lire l’article
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <div className="hidden sm:block">
                      <ShareButtons
                        url={`${window.location.origin}/actualites/${article.slug}`}
                        title={article.title}
                        compact
                        includeCopy={false}
                      />
                    </div>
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
            className="mt-10 sm:mt-12 flex items-center justify-center gap-2"
          >
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPage(p);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={p === safePage ? 'page' : undefined}
                className={`h-11 w-11 sm:h-10 sm:w-10 border text-xs font-medium tabular-nums ${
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
