import { ArrowLeft, ArrowRight, Calendar, CalendarPlus, MapPin } from 'lucide-react';
import { useState } from 'react';
import { EditorialImage } from '../components/EditorialImage';
import { FloatingShareToolbar } from '../components/FloatingShareToolbar';
import { SeoHead } from '../components/SeoHead';
import { ShareButtons } from '../components/ShareButtons';
import { generateEventIcs } from '../shared/calendar';
import type { AlliageEvent, PublicBootstrapData } from '../shared/types';

interface EventsPageProps {
  data: PublicBootstrapData;
  eventSlug?: string;
  hasBottomBanner?: boolean;
  onNavigate: (to: string) => void;
}

const EVENT_TYPES: ('Tous' | AlliageEvent['type'])[] = [
  'Tous',
  'Conférence',
  'Rencontre',
  'Participation institutionnelle',
  'Activité culturelle',
];

function downloadEventCalendarFile(evt: AlliageEvent) {
  const ics = generateEventIcs(evt, window.location.origin);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${evt.slug}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function EventsPage({
  data,
  eventSlug,
  hasBottomBanner = false,
  onNavigate,
}: EventsPageProps) {
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');
  const [selectedType, setSelectedType] =
    useState<'Tous' | AlliageEvent['type']>('Tous');

  if (eventSlug) {
    const evt = data.events.find((e) => e.slug === eventSlug);
    if (!evt) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#090C14]">
            Événement introuvable
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('/evenements')}
            className="mt-6 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#053B80]"
          >
            Retour aux événements
          </button>
        </div>
      );
    }

    const shareUrl = `${window.location.origin}/evenements/${evt.slug}`;
    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: evt.title,
        startDate: evt.date,
        location: { '@type': 'Place', name: evt.location },
        description: evt.description,
        image: evt.imageUrl,
        organizer: {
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
            name: 'Événements',
            item: `${window.location.origin}/evenements`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: evt.title,
            item: shareUrl,
          },
        ],
      },
    ];

    return (
      <div className="bg-white">
        <FloatingShareToolbar
          url={shareUrl}
          title={evt.title}
          hasBottomBanner={hasBottomBanner}
        />
        <SeoHead
          title={`${evt.title} — Événements | ALLIAGE`}
          description={evt.description}
          canonicalPath={`/evenements/${evt.slug}`}
          ogImage={evt.imageUrl}
          structuredData={schemas}
        />

        <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
          <a
            href="/evenements"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/evenements');
            }}
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retour aux événements
          </a>

          <header className="mt-6 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#4A5060]">
              <span className="font-semibold text-[#074FA9]">{evt.type}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {evt.displayDate}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {evt.location}
              </span>
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-[#090C14] sm:text-4xl">
              {evt.title}
            </h1>
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => downloadEventCalendarFile(evt)}
                className="inline-flex min-h-[44px] sm:min-h-[40px] items-center gap-2 border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Ajouter à mon agenda (.ics)
              </button>
              {evt.registrationUrl && !evt.isPast && (
                <a
                  href={evt.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] sm:min-h-[40px] items-center bg-[#074FA9] px-5 py-2 text-xs font-medium text-white hover:bg-[#053B80]"
                >
                  S’inscrire à l’événement
                </a>
              )}
              <ShareButtons
                url={shareUrl}
                title={evt.title}
                compact
                includeCopy={false}
              />
            </div>
          </header>

          <div className="mt-8">
            <EditorialImage
              src={evt.imageUrl}
              alt={evt.imageAlt}
              aspectClass="aspect-[16/9]"
              priority
            />
          </div>

          <div className="mt-10 space-y-8">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Présentation
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#1E2430]">
                {evt.description}
              </p>
            </div>

            {evt.report && (
              <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  Compte rendu et enseignements
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5060]">
                  {evt.report}
                </p>
              </div>
            )}

            <div className="border-t border-slate-200 pt-6">
              <ShareButtons
                url={shareUrl}
                title={evt.title}
                label="Partager cet événement"
                includeCopy
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const matchesType = (evt: AlliageEvent) =>
    selectedType === 'Tous' || evt.type === selectedType;

  const upcomingEvents = data.events.filter((e) => !e.isPast && matchesType(e));
  const pastEvents = data.events.filter((e) => e.isPast && matchesType(e));
  const shown = filter === 'upcoming' ? upcomingEvents : pastEvents;

  const eventSchemas = data.events.map((evt) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: evt.title,
    startDate: evt.date,
    location: {
      '@type': 'Place',
      name: evt.location,
    },
    description: evt.description,
    organizer: {
      '@type': 'Organization',
      name: data.siteSettings.brandName,
    },
  }));

  const renderEventCard = (evt: AlliageEvent) => (
    <article
      key={evt.id}
      className="flex flex-col border border-slate-200 bg-white transition-colors hover:border-slate-300"
    >
      <EditorialImage
        src={evt.imageUrl}
        alt={evt.imageAlt}
        aspectClass="aspect-[16/9]"
      />
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#4A5060]">
            <span className="font-semibold text-[#074FA9]">{evt.type}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {evt.displayDate}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {evt.location}
            </span>
          </div>
          <h2 className="mt-3 font-serif text-xl sm:text-2xl font-semibold text-[#090C14]">
            <a
              href={`/evenements/${evt.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/evenements/${evt.slug}`);
              }}
              className="hover:text-[#074FA9] transition-colors"
            >
              {evt.title}
            </a>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
            {evt.description}
          </p>
          {evt.report && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#090C14]">
                Compte rendu
              </p>
              <p className="mt-1.5 text-sm text-[#4A5060]">{evt.report}</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <a
            href={`/evenements/${evt.slug}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/evenements/${evt.slug}`);
            }}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-medium text-[#074FA9] hover:underline"
          >
            Voir la fiche
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadEventCalendarFile(evt)}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Agenda (.ics)
            </button>
            {evt.registrationUrl && !evt.isPast && (
              <a
                href={evt.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] sm:min-h-[36px] items-center bg-[#074FA9] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#053B80]"
              >
                S’inscrire
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );

  const eventsPage = data.pages.find(
    (p) => p.id === 'page-evenements' || p.slug === '/evenements'
  );
  const eventsEyebrow = eventsPage?.sections.find((s) => s.id === 'eyebrow');

  return (
    <div className="bg-white">
      <SeoHead
        title={
          eventsPage?.seoTitle || 'Événements — ALLIAGE | Rencontres et conférences'
        }
        description={
          eventsPage?.seoDescription ||
          'Calendrier des rencontres institutionnelles, conférences et activités culturelles du réseau ALLIAGE.'
        }
        canonicalPath="/evenements"
        structuredData={eventSchemas}
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
            {eventsEyebrow?.heading || 'Agenda & archives'}
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {eventsPage?.title || 'Événements'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-base leading-relaxed text-[#4A5060]">
            {eventsPage?.subtitle ||
              'Conférences, rencontres institutionnelles et temps forts culturels d’ALLIAGE en France et au Maroc.'}
          </p>
        </div>
      </section>

      {/* Filter Tabs + Type filter */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="inline-flex w-full sm:w-auto self-start border border-slate-200 bg-[#F7F8FA] p-1">
            <button
              type="button"
              onClick={() => setFilter('upcoming')}
              className={`flex-1 sm:flex-initial min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === 'upcoming'
                  ? 'bg-[#074FA9] text-white'
                  : 'text-[#4A5060] hover:text-[#090C14]'
              }`}
            >
              À venir ({upcomingEvents.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('past')}
              className={`flex-1 sm:flex-initial min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === 'past'
                  ? 'bg-[#074FA9] text-white'
                  : 'text-[#4A5060] hover:text-[#090C14]'
              }`}
            >
              Passés ({pastEvents.length})
            </button>
          </div>

          <div>
            <label htmlFor="events-type-filter" className="sr-only">
              Filtrer par format d’événement
            </label>
            <select
              id="events-type-filter"
              value={selectedType}
              onChange={(e) =>
                setSelectedType(e.target.value as 'Tous' | AlliageEvent['type'])
              }
              className="min-h-[44px] sm:min-h-[40px] w-full sm:w-auto border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs text-[#090C14] focus:border-[#074FA9] focus:outline-none"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === 'Tous' ? 'Tous les formats' : t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        {filter === 'upcoming' && upcomingEvents.length === 0 ? (
          <div className="space-y-8 sm:space-y-12">
            <div className="border border-slate-200 bg-[#F7F8FA] p-5 sm:p-10">
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Aucun événement à venir ne correspond à ce filtre.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4A5060]">
                Le programme des prochaines conférences et rencontres de travail
                est régulièrement actualisé. Vous pouvez consulter ci-dessous
                l’archive de nos rencontres passées ou contacter notre équipe.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {selectedType !== 'Tous' && (
                  <button
                    type="button"
                    onClick={() => setSelectedType('Tous')}
                    className="min-h-[44px] border border-slate-300 bg-white px-5 py-2.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                  >
                    Afficher tous les formats
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFilter('past')}
                  className="min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#053B80]"
                >
                  Consulter les événements passés
                </button>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/contact');
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center border border-slate-300 bg-white px-5 py-2.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                >
                  Contacter l’équipe
                </a>
              </div>
            </div>

            {pastEvents.length > 0 && (
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                  Archive des activités passées
                </h2>
                <div className="mt-6 grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2">
                  {pastEvents.map(renderEventCard)}
                </div>
              </div>
            )}
          </div>
        ) : shown.length === 0 ? (
          <div className="border border-slate-200 bg-[#F7F8FA] p-6 sm:p-10 text-center">
            <p className="font-serif text-lg text-[#090C14]">
              Aucun événement passé ne correspond à ce format.
            </p>
            <button
              type="button"
              onClick={() => setSelectedType('Tous')}
              className="mt-4 min-h-[44px] sm:min-h-[40px] border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50"
            >
              Réinitialiser le filtre
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2">
            {shown.map(renderEventCard)}
          </div>
        )}
      </section>
    </div>
  );
}
