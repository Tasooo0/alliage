import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Expand,
  Mail,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { OFFICIAL_ALLIAGE_SVG } from '../components/AlliageLogo';
import {
  CharteGraphiqueModal,
  PressPhotoLightbox,
} from '../components/PressModals';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import {
  BRAND_COLOR_SPECS,
  BRAND_PROPORTIONS,
  BRAND_TYPEFACES,
  CHARTE_GRAPHIQUE_LOGO_DARK_URL,
  CHARTE_GRAPHIQUE_LOGO_TRANSPARENT_URL,
  CHARTE_GRAPHIQUE_LOGO_URL,
  EDITORIAL_GUIDELINES,
  LOGO_USAGE_RULES,
  PRESS_PHOTOS,
} from '../data/pressBrandKit';
import { copyTextToClipboard } from '../lib/clipboard';
import { normalizeSearchText } from '../shared/search';
import type { PublicBootstrapData } from '../shared/types';

interface PressPageProps {
  data: PublicBootstrapData;
}

export function PressPage({ data }: PressPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Toutes');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [charteModalOpen, setCharteModalOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const triggerCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedKey(key);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimerRef.current = null;
      }, 1800);
    }
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const qNorm = normalizeSearchText(searchQuery);
  const filteredReleases = data.pressReleases.filter((pr) => {
    if (categoryFilter !== 'Toutes' && pr.category !== categoryFilter) {
      return false;
    }
    if (!qNorm) return true;
    return normalizeSearchText(
      `${pr.title} ${pr.date} ${pr.summary} ${pr.content}`
    ).includes(qNorm);
  });

  const shareUrl = `${window.location.origin}/espace-presse`;
  const pressPage = data.pages.find(
    (p) => p.id === 'page-presse' || p.slug === '/espace-presse'
  );
  const pressEyebrow = pressPage?.sections.find((s) => s.id === 'eyebrow');

  const institutionalColors = BRAND_COLOR_SPECS.filter(
    (c) => c.tier === 'institutional'
  );
  const editorialColors = BRAND_COLOR_SPECS.filter(
    (c) => c.tier === 'editorial'
  );

  return (
    <div className="bg-white font-['Poppins',sans-serif] text-[#17191D]">
      <SeoHead
        title={
          pressPage?.seoTitle ||
          'Espace presse — ALLIAGE | Charte graphique officielle & kit média'
        }
        description={
          pressPage?.seoDescription ||
          'Communiqués officiels, charte graphique 2026 (20 planches A4), logotype officiel, palette RVB/CMJN, typographies et photothèque approuvée du réseau ALLIAGE.'
        }
        canonicalPath="/espace-presse"
      />

      {/* Official Charter 3px Signature Band */}
      <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
        <span className="bg-[#006233]" />
        <span className="bg-[#C1272D]" />
        <span className="bg-[#020584]" />
      </div>

      {/* Hero Band — Ivoire (#F5F3EF) from Official Charter */}
      <section className="border-b border-[#E8E8E5] bg-[#F5F3EF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-['Spline_Sans_Mono',monospace] text-[11px] font-medium uppercase tracking-[0.16em] text-[#C1272D]">
                {pressEyebrow?.heading || 'Médias & relations presse'} · Édition
                2026 V1.0
              </p>
              <h1 className="mt-2.5 font-serif text-3xl font-semibold leading-tight tracking-[-0.015em] text-[#17191D] sm:text-4xl lg:text-5xl">
                {pressPage?.title || 'Espace presse'}
              </h1>
              <p className="mt-3 text-[14.5px] leading-[1.65] text-[#5D5E63] sm:text-[15px]">
                {pressPage?.subtitle ||
                  'Retrouvez les communiqués officiels d’ALLIAGE, la charte graphique officielle en 20 planches A4 ainsi que le logotype, la palette chromatique et les photographies approuvées.'}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0">
              <button
                type="button"
                onClick={() => setCharteModalOpen(true)}
                className="inline-flex min-h-[44px] sm:min-h-[42px] items-center justify-center gap-2 bg-[#020584] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A10B0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#020584] whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Consulter la charte (20 planches)</span>
              </button>
            </div>
          </div>

          {/* Anchor Jump Strip */}
          <nav
            aria-label="Sections de l’espace presse"
            className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E8E8E5] pt-4 text-xs font-medium text-[#5D5E63]"
          >
            {[
              { href: '#charte', label: '01 · Charte 2026' },
              { href: '#communiques', label: '02 · Communiqués' },
              { href: '#logotype', label: '03 · Logotype' },
              { href: '#palette', label: '04 · Palette & Typographie' },
              { href: '#phototheque', label: '05 · Photothèque (5)' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-['Spline_Sans_Mono',monospace] text-[11px] tracking-[0.04em] transition-colors hover:text-[#020584] whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* 01 · Official Graphic Charter Highlight Band */}
      <section
        id="charte"
        className="border-b border-[#E8E8E5] bg-white scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid grid-cols-1 border border-[#E8E8E5] bg-[#F5F3EF] lg:grid-cols-12">
            {/* Cover Preview */}
            <div className="flex flex-col justify-between border-b border-[#E8E8E5] bg-white p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between border-b border-[#E8E8E5] pb-3 font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#777777]">
                <span>Charte graphique officielle</span>
                <span className="tabular-nums">V1.0 · 2026</span>
              </div>

              <div className="my-6 flex items-center justify-center py-2">
                <img
                  src={CHARTE_GRAPHIQUE_LOGO_URL}
                  alt="Logo officiel ALLIAGE — Deux nations, une ambition"
                  referrerPolicy="no-referrer"
                  className="max-h-[155px] w-auto object-contain sm:max-h-[180px]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#E8E8E5] pt-3 font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#5D5E63]">
                <span>Format A4 · 20 planches</span>
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-[#006233]" />
                  <span className="h-2 w-2 bg-[#C1272D]" />
                  <span className="h-2 w-2 bg-[#020584]" />
                </span>
              </div>
            </div>

            {/* Charter Details & Actions */}
            <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-7">
              <div>
                <p className="font-['Spline_Sans_Mono',monospace] text-[11px] font-medium uppercase tracking-[0.16em] text-[#006233]">
                  01 · Document de référence officiel
                </p>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#17191D] sm:text-3xl">
                  Charte Graphique Officielle ALLIAGE
                </h2>
                <p className="mt-3 max-w-2xl text-[14px] leading-[1.65] text-[#5D5E63]">
                  Guide complet d’identité visuelle destiné aux journalistes,
                  agences et imprimeurs : logotype intangible, système
                  chromatique RVB &amp; CMJN (#006233, #C1272D, #020584),
                  hiérarchie typographique Playfair / Poppins / Spline Sans
                  Mono, direction photographique, gabarits éditoriaux et
                  spécifications techniques.
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#E8E8E5] pt-4 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.1em] text-[#777777]">
                      Planches
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#17191D] tabular-nums">
                      20 pages A4
                    </dd>
                  </div>
                  <div>
                    <dt className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.1em] text-[#777777]">
                      Couleurs
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#17191D]">
                      RVB &amp; CMJN
                    </dd>
                  </div>
                  <div>
                    <dt className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.1em] text-[#777777]">
                      Polices
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#17191D]">
                      Playfair · Poppins
                    </dd>
                  </div>
                  <div>
                    <dt className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.1em] text-[#777777]">
                      Photos incluses
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#17191D] tabular-nums">
                      05 visuels HD
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => setCharteModalOpen(true)}
                  className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 bg-[#020584] px-5 py-2.5 text-[13px] font-semibold tracking-[0.01em] text-white shadow-sm transition-all duration-200 hover:bg-[#0A10B0] hover:shadow-md active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#020584] sm:w-auto whitespace-nowrap"
                >
                  <Expand
                    className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span>Ouvrir plein écran</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 · Press Releases + Sticky Press Contact */}
      <section
        id="communiques"
        className="border-b border-[#E8E8E5] bg-white scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Press Releases */}
            <div className="lg:col-span-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-['Spline_Sans_Mono',monospace] text-[11px] font-medium uppercase tracking-[0.16em] text-[#C1272D]">
                    02 · Archives officielles
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#17191D] sm:text-[28px]">
                    Communiqués et annonces officielles
                  </h2>
                </div>
                <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#777777] tabular-nums">
                  {String(filteredReleases.length).padStart(2, '0')} document
                  {filteredReleases.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]"
                    aria-hidden="true"
                  />
                  <label htmlFor="press-search" className="sr-only">
                    Rechercher un communiqué
                  </label>
                  <input
                    id="press-search"
                    type="search"
                    placeholder="Rechercher un communiqué..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="min-h-[44px] sm:min-h-[40px] w-full border border-[#E8E8E5] bg-[#F5F3EF]/60 pl-9 pr-3 py-1.5 text-sm sm:text-xs text-[#17191D] placeholder:text-[#777777] focus:border-[#020584] focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filtrer par type d’annonce"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[44px] sm:min-h-[40px] border border-[#E8E8E5] bg-white px-3 py-1.5 text-sm sm:text-xs text-[#17191D] focus:border-[#020584] focus:outline-none"
                >
                  <option value="Toutes">Toutes les annonces</option>
                  <option value="Communiqué officiel">
                    Communiqué officiel
                  </option>
                  <option value="Annonce institutionnelle">
                    Annonce institutionnelle
                  </option>
                </select>
              </div>

              {filteredReleases.length === 0 ? (
                <div className="mt-5 border border-[#E8E8E5] bg-[#F5F3EF] p-8 text-center">
                  <p className="text-sm text-[#5D5E63]">
                    Aucun communiqué ne correspond à votre recherche.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {filteredReleases.map((pr) => {
                    const copyKey = `release-${pr.id}`;
                    const citation = `${pr.title} (${pr.date}) — Source : ALLIAGE (alliage.net). ${pr.summary}`;
                    return (
                      <article
                        key={pr.id}
                        className="border border-[#E8E8E5] bg-white p-5 transition-colors hover:border-[#020584]/40 sm:p-6"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#777777]">
                          <span className="font-['Spline_Sans_Mono',monospace] text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#C1272D]">
                            {pr.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{pr.date}</span>
                        </div>
                        <h3 className="mt-2.5 font-serif text-xl font-semibold leading-snug text-[#17191D]">
                          {pr.title}
                        </h3>
                        <p className="mt-2.5 text-[13.5px] leading-[1.65] text-[#5D5E63]">
                          {pr.content}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E8E5] pt-3.5">
                          <button
                            type="button"
                            onClick={() => triggerCopy(copyKey, citation)}
                            className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
                              copiedKey === copyKey
                                ? 'border-[#006233] bg-[#F5FFF3] text-[#006233]'
                                : 'border-[#E8E8E5] bg-white text-[#17191D] hover:border-[#020584] hover:text-[#020584]'
                            }`}
                          >
                            {copiedKey === copyKey ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Citation copiée</span>
                              </>
                            ) : (
                              <>
                                <Copy
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Copier la citation</span>
                              </>
                            )}
                          </button>
                          <ShareButtons
                            url={shareUrl}
                            title={pr.title}
                            compact
                            includeCopy={false}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Press Contact Card */}
            <aside className="lg:col-span-4">
              <div className="overflow-hidden border border-[#E8E8E5] bg-[#F5F3EF] lg:sticky lg:top-24">
                <div
                  className="grid h-[3px] w-full grid-cols-3"
                  aria-hidden="true"
                >
                  <span className="bg-[#006233]" />
                  <span className="bg-[#C1272D]" />
                  <span className="bg-[#020584]" />
                </div>

                <div className="border-b border-[#E8E8E5] px-6 py-5">
                  <p className="font-['Spline_Sans_Mono',monospace] text-[10px] font-medium uppercase tracking-[0.16em] text-[#C1272D]">
                    Relations médias
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl font-semibold leading-tight text-[#17191D]">
                    Contact presse
                  </h2>
                  <p className="mt-2 text-[13px] leading-[1.6] text-[#5D5E63]">
                    Pour toute demande d’entretien, de visuel haute définition ou
                    d’accréditation, contactez directement le service presse.
                  </p>
                </div>

                <div className="space-y-4 p-6">
                  <ul className="space-y-2.5">
                    <li className="group flex min-h-[60px] items-center justify-between gap-3 border border-[#E8E8E5] bg-white px-3.5 py-2.5 transition-colors hover:border-[#020584]/50">
                      <a
                        href={`mailto:${data.siteSettings.pressEmail}`}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#020584]"
                      >
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#020584]/8 text-[#020584] transition-colors group-hover:bg-[#020584] group-hover:text-white">
                          <Mail className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#777777]">
                            Courriel presse
                          </span>
                          <span className="block truncate text-[13px] font-semibold text-[#17191D] group-hover:text-[#020584]">
                            {data.siteSettings.pressEmail}
                          </span>
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          triggerCopy(
                            'press-email',
                            data.siteSettings.pressEmail
                          )
                        }
                        aria-label="Copier l’adresse e-mail presse"
                        title={
                          copiedKey === 'press-email'
                            ? 'Adresse copiée'
                            : 'Copier l’adresse e-mail'
                        }
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#020584] ${
                          copiedKey === 'press-email'
                            ? 'border-[#006233] bg-[#F5FFF3] text-[#006233]'
                            : 'border-[#E8E8E5] bg-[#F5F3EF] text-[#5D5E63] hover:border-[#020584] hover:bg-white hover:text-[#020584]'
                        }`}
                      >
                        {copiedKey === 'press-email' ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </li>

                    <li className="group flex min-h-[60px] items-center justify-between gap-3 border border-[#E8E8E5] bg-white px-3.5 py-2.5 transition-colors hover:border-[#006233]/50">
                      <a
                        href={`tel:${data.siteSettings.phone.replace(/\s+/g, '')}`}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006233]"
                      >
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#006233]/10 text-[#006233] transition-colors group-hover:bg-[#006233] group-hover:text-white">
                          <Phone className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#777777]">
                            Téléphone
                          </span>
                          <span className="block truncate text-[13px] font-semibold text-[#17191D] tabular-nums group-hover:text-[#006233]">
                            {data.siteSettings.phone}
                          </span>
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          triggerCopy('press-phone', data.siteSettings.phone)
                        }
                        aria-label="Copier le téléphone presse"
                        title={
                          copiedKey === 'press-phone'
                            ? 'Numéro copié'
                            : 'Copier le numéro de téléphone'
                        }
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006233] ${
                          copiedKey === 'press-phone'
                            ? 'border-[#006233] bg-[#F5FFF3] text-[#006233]'
                            : 'border-[#E8E8E5] bg-[#F5F3EF] text-[#5D5E63] hover:border-[#006233] hover:bg-white hover:text-[#006233]'
                        }`}
                      >
                        {copiedKey === 'press-phone' ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  </ul>

                  <a
                    href={`mailto:${data.siteSettings.pressEmail}?subject=${encodeURIComponent('Demande presse — ALLIAGE')}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#020584] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A10B0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#020584]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Écrire au service presse</span>
                  </a>

                  <p
                    role="status"
                    aria-live="polite"
                    className="sr-only"
                  >
                    {copiedKey === 'press-email'
                      ? 'Adresse e-mail presse copiée dans le presse-papiers.'
                      : copiedKey === 'press-phone'
                        ? 'Numéro de téléphone presse copié dans le presse-papiers.'
                        : ''}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 03 · Official Logotype & Usage Rules (Page 04 of Charter) */}
      <section
        id="logotype"
        className="border-b border-[#E8E8E5] bg-[#F5F3EF] scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-['Spline_Sans_Mono',monospace] text-[11px] font-medium uppercase tracking-[0.16em] text-[#020584]">
                03 · Planche 04 / 20
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#17191D] sm:text-[28px]">
                Logotype officiel et règles d’utilisation
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={CHARTE_GRAPHIQUE_LOGO_URL}
                download="ALLIAGE-Logo-Officiel-Charte.png"
                className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#020584] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A10B0] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logo PNG</span>
              </a>
              <a
                href={CHARTE_GRAPHIQUE_LOGO_TRANSPARENT_URL}
                download="ALLIAGE-Logo-HD-Transparent.png"
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#17191D] bg-white px-3.5 py-2 text-xs font-medium text-[#17191D] transition-colors hover:bg-[#17191D] hover:text-white whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>PNG Transparent HD</span>
              </a>
              <a
                href={CHARTE_GRAPHIQUE_LOGO_DARK_URL}
                download="ALLIAGE-Logo-Blanc-Fond-Sombre.png"
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#17191D] bg-[#17191D] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020584] hover:border-[#020584] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logo blanc PNG</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    'alliage-logo-officiel.svg',
                    OFFICIAL_ALLIAGE_SVG,
                    'image/svg+xml'
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E8E8E5] bg-white px-3.5 py-2 text-xs font-medium text-[#5D5E63] transition-colors hover:border-[#020584] hover:text-[#020584] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vectoriel SVG</span>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* 1 · Light Surface Preview */}
            <div className="flex flex-col border border-[#E8E8E5] bg-white">
              <div className="flex min-h-[210px] flex-1 items-center justify-center p-8">
                <img
                  src={CHARTE_GRAPHIQUE_LOGO_URL}
                  alt="Logo officiel ALLIAGE sur fond blanc"
                  referrerPolicy="no-referrer"
                  className="max-h-[145px] w-auto object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-[#E8E8E5] bg-[#F5F3EF]/60 px-4 py-2.5 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#006233]">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Fond blanc / ivoire</span>
                </span>
                <span className="shrink-0 font-['Spline_Sans_Mono',monospace] text-[10px] text-[#777777]">
                  #FFFFFF · #F5F3EF
                </span>
              </div>
            </div>

            {/* 2 · Dark Surface Monochrome White Logo Preview */}
            <div className="flex flex-col border border-[#E8E8E5] bg-[#17191D]">
              <div className="flex min-h-[210px] flex-1 items-center justify-center p-8">
                <img
                  src={CHARTE_GRAPHIQUE_LOGO_DARK_URL}
                  alt="Logo officiel ALLIAGE monochrome blanc sur fond sombre"
                  referrerPolicy="no-referrer"
                  className="max-h-[145px] w-auto object-contain mix-blend-screen"
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#22252A] px-4 py-2.5 text-xs text-white">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#C6C6CB]">
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#5BD18B]"
                    aria-hidden="true"
                  />
                  <span className="truncate">Fond sombre · Blanc</span>
                </span>
                <span className="shrink-0 font-['Spline_Sans_Mono',monospace] text-[10px] text-[#C6C6CB]">
                  #17191D
                </span>
              </div>
            </div>

            {/* 3 · Dark Surface with Original Color Logo in White Cartouche */}
            <div className="flex flex-col border border-[#E8E8E5] bg-[#17191D] md:col-span-2 lg:col-span-1">
              <div className="flex min-h-[210px] flex-1 items-center justify-center p-8">
                <div className="bg-white px-7 py-5">
                  <img
                    src={CHARTE_GRAPHIQUE_LOGO_URL}
                    alt="Logo officiel ALLIAGE original en cartouche blanc sur fond sombre"
                    referrerPolicy="no-referrer"
                    className="max-h-[110px] w-auto object-contain"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#22252A] px-4 py-2.5 text-xs text-white">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#C6C6CB]">
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#5BD18B]"
                    aria-hidden="true"
                  />
                  <span className="truncate">Fond sombre · Original</span>
                </span>
                <span className="shrink-0 font-['Spline_Sans_Mono',monospace] text-[10px] text-[#C6C6CB]">
                  #17191D
                </span>
              </div>
            </div>
          </div>

          {/* Minimum Sizes + Strictly Forbidden */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="grid grid-cols-2 border border-[#E8E8E5] bg-white lg:col-span-5">
              <div className="border-r border-[#E8E8E5] p-4 sm:p-5">
                <p className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#777777]">
                  Print minimum
                </p>
                <p className="mt-1.5 font-serif text-2xl font-semibold text-[#17191D] tabular-nums">
                  {LOGO_USAGE_RULES.printMin}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5D5E63]">
                  Largeur minimale imprimée
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#777777]">
                  Digital minimum
                </p>
                <p className="mt-1.5 font-serif text-2xl font-semibold text-[#17191D] tabular-nums">
                  {LOGO_USAGE_RULES.digitalMin}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5D5E63]">
                  Largeur minimale à l’écran
                </p>
              </div>
              <p className="col-span-2 border-t border-[#E8E8E5] bg-[#F5F3EF]/60 px-4 py-2 text-[11.5px] text-[#5D5E63]">
                {LOGO_USAGE_RULES.clearSpace}
              </p>
            </div>

            <div className="border border-[#E8E8E5] bg-white p-4 sm:p-5 lg:col-span-7">
              <p className="font-['Spline_Sans_Mono',monospace] text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#C1272D]">
                Usages strictement proscrits
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-2 text-[12.5px] text-[#17191D] sm:grid-cols-2">
                {LOGO_USAGE_RULES.forbidden.map((rule) => (
                  <li
                    key={rule}
                    className="flex items-start gap-2 border border-[#E8E8E5] bg-[#FFEDEB]/40 px-3 py-2"
                  >
                    <X
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C1272D]"
                      aria-hidden="true"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 04 · Official Chromatic System & Typography (Pages 05 & 06) */}
      <section
        id="palette"
        className="border-b border-[#E8E8E5] bg-white scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-['Spline_Sans_Mono',monospace] text-[11px] font-medium uppercase tracking-[0.16em] text-[#006233]">
                04 · Planches 05 &amp; 06 / 20
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#17191D] sm:text-[28px]">
                Palette chromatique &amp; système typographique
              </h2>
            </div>
            <p className="text-xs text-[#777777]">
              Cliquez sur un code couleur pour copier sa valeur HEX.
            </p>
          </div>

          {/* 5 Institutional Colors */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {institutionalColors.map((color) => {
              const isCopied = copiedKey === color.id;
              return (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => triggerCopy(color.id, color.hex)}
                  className="group flex flex-col border border-[#E8E8E5] bg-white text-left transition-colors hover:border-[#020584] focus-visible:outline-2 focus-visible:outline-[#020584]"
                >
                  <div
                    className={`flex h-20 w-full items-end justify-between p-3 ${
                      color.hex === '#FFFFFF'
                        ? 'border-b border-[#E8E8E5]'
                        : ''
                    }`}
                    style={{ backgroundColor: color.hex }}
                  >
                    <span
                      className={`font-['Spline_Sans_Mono',monospace] text-xs font-medium ${
                        color.darkText ? 'text-[#17191D]' : 'text-white'
                      }`}
                    >
                      {color.hex}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.08em] ${
                        color.darkText
                          ? 'text-[#17191D]/80'
                          : 'text-white/90'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Copié
                        </>
                      ) : (
                        <Copy
                          className="h-3 w-3 opacity-60 transition-opacity group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <p className="text-[13px] font-semibold text-[#17191D]">
                        {color.name}
                      </p>
                      <p className="text-[11px] text-[#777777]">{color.role}</p>
                    </div>
                    <dl className="mt-2.5 space-y-0.5 border-t border-[#E8E8E5] pt-2 font-['Spline_Sans_Mono',monospace] text-[10px] text-[#5D5E63] tabular-nums">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#777777]">RVB</dt>
                        <dd>{color.rgb}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#777777]">CMJN</dt>
                        <dd>{color.cmyk}</dd>
                      </div>
                    </dl>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3 Editorial Complements + 65/20/15 Usage Bar */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
              {editorialColors.map((color) => {
                const isCopied = copiedKey === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => triggerCopy(color.id, color.hex)}
                    className="flex items-center gap-3 border border-[#E8E8E5] bg-white p-3 text-left transition-colors hover:border-[#020584]"
                  >
                    <span
                      className="h-10 w-10 shrink-0 border border-[#E8E8E5]"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#17191D]">
                        {color.name}
                      </p>
                      <p className="font-['Spline_Sans_Mono',monospace] text-[10.5px] text-[#5D5E63]">
                        {isCopied ? 'Copié ✓' : color.hex}
                      </p>
                      <p className="truncate text-[10.5px] text-[#777777]">
                        {color.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-center border border-[#E8E8E5] bg-[#F5F3EF] p-4 lg:col-span-5">
              <p className="font-['Spline_Sans_Mono',monospace] text-[10px] font-medium uppercase tracking-[0.14em] text-[#5D5E63]">
                Proportions recommandées
              </p>
              <div
                className="mt-2.5 flex h-3 w-full overflow-hidden border border-[#E8E8E5]"
                aria-hidden="true"
              >
                {BRAND_PROPORTIONS.map((item) => (
                  <span
                    key={item.label}
                    style={{
                      width: `${item.percent}%`,
                      backgroundColor: item.bg,
                    }}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#5D5E63] tabular-nums">
                {BRAND_PROPORTIONS.map((item) => (
                  <span key={item.label}>
                    <strong className="text-[#17191D]">{item.percent} %</strong>{' '}
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Official Typography Specimens */}
          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {BRAND_TYPEFACES.map((font) => (
              <div
                key={font.family}
                className="flex flex-col justify-between border border-[#E8E8E5] bg-[#F5F3EF]/60 p-5"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-[#E8E8E5] pb-2.5">
                    <span className="font-semibold text-[#17191D]">
                      {font.family}
                    </span>
                    <span className="font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.08em] text-[#777777]">
                      Google Fonts
                    </span>
                  </div>
                  <p className="mt-4 min-h-[68px]">{/* Specimen */}
                    <span className={font.sampleClass}>{font.specimen}</span>
                  </p>
                </div>
                <div className="mt-4 border-t border-[#E8E8E5] pt-3">
                  <p className="text-xs font-medium text-[#17191D]">
                    {font.role}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#5D5E63]">
                    {font.usage}
                  </p>
                  <p className="mt-1 font-['Spline_Sans_Mono',monospace] text-[10px] text-[#777777]">
                    {font.weights}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Editorial Do / Don't Summary (Page 19) */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="border border-[#E8E8E5] bg-[#F5FFF3]/60 p-5">
              <p className="inline-flex items-center gap-1.5 font-['Spline_Sans_Mono',monospace] text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#006233]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Recommandé (Planche 19)
              </p>
              <ul className="mt-3 space-y-1.5 text-[12.5px] text-[#17191D]">
                {EDITORIAL_GUIDELINES.recommended.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#006233]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border border-[#E8E8E5] bg-[#FFEDEB]/40 p-5">
              <p className="inline-flex items-center gap-1.5 font-['Spline_Sans_Mono',monospace] text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#C1272D]">
                <X className="h-3.5 w-3.5" aria-hidden="true" />À proscrire
                (Planche 19)
              </p>
              <ul className="mt-3 space-y-1.5 text-[12.5px] text-[#17191D]">
                {EDITORIAL_GUIDELINES.forbidden.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#C1272D]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 05 · Official Approved Photography Library (All 5 Uploaded Photos) */}
      <section
        id="phototheque"
        className="bg-[#F5F3EF] scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-['Spline_Sans_Mono',monospace] text-[11px] font-medium uppercase tracking-[0.16em] text-[#C1272D]">
                05 · Direction photographique (Planche 09)
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#17191D] sm:text-[28px]">
                Photothèque officielle approuvée
              </h2>
              <p className="mt-1.5 max-w-2xl text-[13.5px] text-[#5D5E63]">
                Cinq photographies officielles issues de la charte graphique
                2026, autorisées pour la couverture rédactionnelle avec mention
                de crédit « © ALLIAGE ».
              </p>
            </div>
            <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#777777] tabular-nums">
              05 visuels · Aperçu officiel
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRESS_PHOTOS.map((photo, index) => (
              <figure
                key={photo.id}
                className={`group flex flex-col border border-[#E8E8E5] bg-white ${
                  photo.featuredSpan ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`Agrandir : ${photo.title}`}
                  className={`relative block w-full overflow-hidden ${photo.frameBgClass ?? 'bg-[#F5F3EF]'} text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#020584] ${photo.aspectClass}`}
                >
                  <img
                    src={photo.url}
                    alt={photo.alt}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full ${photo.objectFitClass ?? 'object-cover'} transition-transform duration-300 group-hover:scale-[1.02] ${photo.id === 'press-photo-portrait-01' ? 'lg:absolute lg:inset-0' : ''} ${photo.objectPositionClass}`}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center border border-white/25 bg-[#17191D]/75 text-white opacity-90 transition-opacity group-hover:bg-[#020584] sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </span>
                </button>

                <figcaption
                  className={`flex flex-col justify-between gap-3 border-t border-[#E8E8E5] p-3.5 ${
                    photo.id === 'press-photo-portrait-01'
                      ? 'flex-1 lg:flex-none'
                      : 'flex-1'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-['Spline_Sans_Mono',monospace] text-[10px] uppercase tracking-[0.1em] text-[#777777]">
                      <span className="truncate">{photo.category}</span>
                      <span className="shrink-0 tabular-nums">
                        {photo.formatLabel}
                      </span>
                    </div>
                    <p className="mt-1 font-serif text-[15px] font-semibold leading-snug text-[#17191D]">
                      {photo.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#777777]">
                      {photo.location} · {photo.credit}
                    </p>
                  </div>

                  <div className="flex items-center border-t border-[#E8E8E5] pt-2.5">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(index)}
                      className="inline-flex min-h-[38px] sm:min-h-[32px] w-full items-center justify-center gap-1.5 border border-[#E8E8E5] bg-[#F5F3EF] px-2.5 text-[11.5px] font-medium text-[#17191D] transition-colors hover:border-[#020584] hover:text-[#020584]"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Aperçu</span>
                    </button>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <CharteGraphiqueModal
        open={charteModalOpen}
        onClose={() => setCharteModalOpen(false)}
      />

      <PressPhotoLightbox
        photos={PRESS_PHOTOS}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
