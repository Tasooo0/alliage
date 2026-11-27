import { Check, Copy, Download, Mail, Phone, Search } from 'lucide-react';
import { useState } from 'react';
import {
  AlliageLogo,
  OFFICIAL_ALLIAGE_SVG,
  OFFICIAL_LOGO_URL,
} from '../components/AlliageLogo';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { copyTextToClipboard } from '../lib/clipboard';
import { normalizeSearchText } from '../shared/search';
import type { PublicBootstrapData } from '../shared/types';

interface PressPageProps {
  data: PublicBootstrapData;
}

export function PressPage({ data }: PressPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Toutes');
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const copyPressCitation = async (id: string, title: string, date: string, summary: string) => {
    const text = `${title} (${date}) — Source : ALLIAGE (alliage.net). ${summary}`;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const downloadInstitutionalKit = () => {
    const text = [
      'ALLIAGE — Deux Nations. Une Ambition.',
      '======================================',
      '',
      `Principe fondateur : « ${data.siteSettings.foundingPrinciple} »`,
      'Création : 28 août 2026',
      'Président d’honneur : André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI (audience du 19 octobre 2026 au Palais Royal de Rabat)',
      `Directeur de la publication : ${data.siteSettings.publicationDirector}`,
      `Contact presse : ${data.siteSettings.pressEmail} | ${data.siteSettings.phone}`,
      '',
      `${data.domains.length} DOMAINES D’ACTION :`,
      ...data.domains.map((d) => `- ${d.name} : ${d.description}`),
      '',
      'MEMBRES FONDATEURS :',
      ...data.members
        .filter((m) => m.category === 'Fondateur')
        .map((m) => `- ${m.fullName} — ${m.title}`),
      '',
      'CHARTE CHROMATIQUE OFFICIELLE DU LOGO :',
      '- Bleu Cobalt : #074FA9',
      '- Vert Émeraude : #058F37',
      '- Rouge Carmin : #E10407',
      '- Encre Nuit : #090C14 / Blanc : #FFFFFF',
    ].join('\n');
    downloadFile(
      'ALLIAGE-Dossier-Institutionnel-Presse.txt',
      text,
      'text/plain;charset=utf-8'
    );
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
  const charteSec = pressPage?.sections.find((s) => s.id === 'charte-usage');

  return (
    <div className="bg-white">
      <SeoHead
        title={
          pressPage?.seoTitle ||
          'Espace presse — ALLIAGE | Communiqués et kit média'
        }
        description={
          pressPage?.seoDescription ||
          'Communiqués officiels, contact presse, logo officiel, charte graphique et présentation institutionnelle du réseau ALLIAGE.'
        }
        canonicalPath="/espace-presse"
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C40406]">
            {pressEyebrow?.heading || 'Médias & relations presse'}
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {pressPage?.title || 'Espace presse'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-base leading-relaxed text-[#4A5060]">
            {pressPage?.subtitle ||
              'Retrouvez les communiqués officiels d’ALLIAGE, les éléments de présentation institutionnelle ainsi que les ressources graphiques et photographiques approuvées pour la presse.'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Press releases */}
          <div className="lg:col-span-7">
            <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
              Communiqués et annonces officielles
            </h2>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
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
                  className="min-h-[40px] w-full border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-[#074FA9] focus:outline-none"
                />
              </div>
              <select
                aria-label="Filtrer par type d’annonce"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[40px] border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#074FA9] focus:outline-none"
              >
                <option value="Toutes">Toutes les annonces</option>
                <option value="Communiqué officiel">Communiqué officiel</option>
                <option value="Annonce institutionnelle">
                  Annonce institutionnelle
                </option>
              </select>
            </div>

            {filteredReleases.length === 0 ? (
              <div className="mt-6 border border-slate-200 bg-[#F7F8FA] p-8 text-center">
                <p className="text-sm text-[#4A5060]">
                  Aucun communiqué ne correspond à votre recherche.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                {filteredReleases.map((pr) => (
                  <article
                    key={pr.id}
                    className="border border-slate-200 bg-white p-4 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5060]">
                      <span className="font-semibold text-[#C40406]">
                        {pr.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pr.date}</span>
                    </div>
                    <h3 className="mt-3 font-serif text-xl font-semibold text-[#090C14]">
                      {pr.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
                      {pr.content}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() =>
                          copyPressCitation(pr.id, pr.title, pr.date, pr.summary)
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                      >
                        {copiedId === pr.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#04762D]" />
                            <span>Citation copiée</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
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
                ))}
              </div>
            )}
          </div>

          {/* Press Contact + Media Kit */}
          <aside className="lg:col-span-5 space-y-6 sm:space-y-8">
            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Contact presse
              </h2>
              <p className="mt-2 text-sm text-[#4A5060]">
                Pour toute demande d’entretien, de précision ou d’accréditation :
              </p>
              <div className="mt-4 space-y-2.5 text-sm text-[#090C14]">
                <a
                  href={`mailto:${data.siteSettings.pressEmail}`}
                  className="flex items-center gap-2 hover:text-[#074FA9]"
                >
                  <Mail className="h-4 w-4 text-[#4A5060]" />
                  {data.siteSettings.pressEmail}
                </a>
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-4 w-4 text-[#4A5060]" />
                  <span dir="ltr" className="inline-block">
                    {data.siteSettings.phone}
                  </span>
                </p>
              </div>
            </div>

            <div className="border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Kit média officiel
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#4A5060]">
                {charteSec?.body ||
                  'L’utilisation du logotype et des visuels officiels est strictement réservée à la couverture rédactionnelle d’ALLIAGE. Ne pas modifier les proportions ni les couleurs.'}
              </p>

              <div className="mt-5 flex flex-col gap-4 border border-slate-200 bg-[#F7F8FA] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="border border-slate-200 bg-white p-2 self-start">
                  <AlliageLogo layout="full" className="h-24 w-24" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={OFFICIAL_LOGO_URL}
                    download="ALLIAGE-logo-officiel.png"
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#074FA9] bg-[#074FA9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#053B80]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Logo PNG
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
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Logo SVG
                  </button>
                </div>
              </div>

              {/* Official Logo Color Swatches */}
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5060]">
                  Charte chromatique du logo
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                  {[
                    { name: 'Bleu ALLIAGE', hex: '#074FA9' },
                    { name: 'Vert ALLIAGE', hex: '#058F37' },
                    { name: 'Rouge ALLIAGE', hex: '#E10407' },
                    { name: 'Encre Nuit', hex: '#090C14' },
                  ].map((c) => (
                    <div
                      key={c.hex}
                      className="flex items-center gap-2.5 border border-slate-200 bg-white p-2"
                    >
                      <span
                        className="h-4 w-4 shrink-0"
                        style={{ backgroundColor: c.hex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#090C14] truncate">
                          {c.name}
                        </p>
                        <p className="font-mono text-[#4A5060]">{c.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={downloadInstitutionalKit}
                  className="flex min-h-[42px] w-full items-center justify-between border border-slate-300 px-4 py-2.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                >
                  <span>Dossier de présentation &amp; biographies</span>
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex min-h-[42px] w-full items-center justify-between border border-slate-300 px-4 py-2.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                >
                  <span>Imprimer / Enregistrer en PDF</span>
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5060]">
                  Photographies approuvées
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {data.media.slice(0, 4).map((m) => (
                    <a
                      key={m.id}
                      href={m.url}
                      download
                      className="group block border border-slate-200 p-1.5 hover:border-[#074FA9]"
                    >
                      <img
                        src={m.url}
                        alt={m.alt}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <span className="mt-1.5 block truncate text-[11px] text-[#4A5060] group-hover:text-[#074FA9]">
                        {m.title}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
