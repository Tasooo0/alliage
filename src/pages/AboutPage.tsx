import { ArrowRight } from 'lucide-react';
import { AlliageLogo } from '../components/AlliageLogo';
import { EditorialImage } from '../components/EditorialImage';
import { SeoHead } from '../components/SeoHead';
import type { PublicBootstrapData } from '../shared/types';

interface AboutPageProps {
  data: PublicBootstrapData;
  onNavigate: (to: string) => void;
}

export function AboutPage({ data, onNavigate }: AboutPageProps) {
  const page = data.pages.find((p) => p.slug === '/a-propos');
  const sections = page?.sections ?? [];

  return (
    <div className="bg-white">
      <SeoHead
        title={page?.seoTitle || 'À propos — ALLIAGE'}
        description={
          page?.seoDescription ||
          'Histoire, vision, mission, valeurs et indépendance du réseau franco-marocain ALLIAGE.'
        }
        canonicalPath="/a-propos"
      />

      {/* Header */}
      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
            Présentation institutionnelle
          </p>
          <h1 className="mt-2.5 sm:mt-3 max-w-3xl font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {page?.title || 'À propos d’ALLIAGE'}
          </h1>
          <p className="mt-3 sm:mt-5 max-w-2xl text-base leading-relaxed text-[#4A5060] sm:text-lg">
            {page?.subtitle}
          </p>
        </div>
      </section>

      {/* Core Institutional Pillars */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-7 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5 space-y-5 sm:space-y-6">
              <EditorialImage
                src="/src/assets/images/action_palais_rabat_1794663504529.jpg"
                alt="Salon de dialogue institutionnel franco-marocain"
                caption="ALLIAGE — Diplomatie citoyenne et coopération entre la France et le Maroc."
              />
              <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  <div className="border border-slate-200 bg-white p-2.5 shrink-0">
                    <AlliageLogo layout="full" className="h-[76px] w-[76px] sm:h-[84px] sm:w-[84px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
                      Principe fondateur
                    </p>
                    <p className="mt-1.5 font-serif text-base sm:text-lg italic leading-relaxed text-[#090C14]">
                      « {data.siteSettings.foundingPrinciple} »
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-slate-200">
              {sections.map((sec, idx) => (
                <article key={sec.id} className="py-5 sm:py-7 first:pt-5 sm:first:pt-6">
                  <div className="flex items-baseline gap-3.5 sm:gap-4">
                    <span className="font-mono text-xs text-[#074FA9] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#090C14]">
                        {sec.heading}
                      </h2>
                      <p className="mt-2.5 sm:mt-3 text-base leading-relaxed text-[#4A5060]">
                        {sec.body}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Editable Chronological Timeline */}
      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#04762D]">
              Repères chronologiques
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#090C14]">
              Jalons vérifiés d’ALLIAGE
            </h2>
          </div>

          <ol className="mt-7 sm:mt-10 space-y-5 sm:space-y-6 border-t border-slate-200 pt-6 sm:pt-8">
            {data.timeline.map((milestone) => (
              <li
                key={milestone.id}
                className="grid grid-cols-1 gap-2 sm:gap-3 border-b border-slate-200 pb-5 sm:pb-6 md:grid-cols-12"
              >
                <div className="md:col-span-3">
                  <span className="font-mono text-sm font-medium text-[#074FA9] tabular-nums">
                    {milestone.date}
                  </span>
                </div>
                <div className="md:col-span-9">
                  <h3 className="font-serif text-xl font-semibold text-[#090C14]">
                    {milestone.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5060]">
                    {milestone.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 sm:mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <a
              href="/le-reseau"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/le-reseau');
              }}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#074FA9] px-6 py-3 text-sm font-medium text-white hover:bg-[#053B80] transition-colors"
            >
              Rencontrer les membres fondateurs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="/almanach"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/almanach');
              }}
              className="inline-flex min-h-[46px] items-center justify-center border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-[#090C14] hover:bg-slate-50 transition-colors"
            >
              Découvrir L’Almanach
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
