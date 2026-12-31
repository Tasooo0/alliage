import { SeoHead } from '../components/SeoHead';
import type { PublicBootstrapData } from '../shared/types';

interface LegalPageProps {
  mode: 'mentions' | 'privacy' | 'cookies';
  data: PublicBootstrapData;
  onOpenCookieSettings: () => void;
}

export function LegalPage({
  mode,
  data,
  onOpenCookieSettings,
}: LegalPageProps) {
  const defaultTitles = {
    mentions: 'Mentions légales',
    privacy: 'Politique de confidentialité (RGPD & Loi 09-08)',
    cookies: 'Politique de gestion des cookies',
  };
  const slugByMode = {
    mentions: '/mentions-legales',
    privacy: '/politique-de-confidentialite',
    cookies: '/politique-de-cookies',
  };

  const canonicalPath = slugByMode[mode];
  const cmsPage = data.pages.find((p) => p.slug === canonicalPath);
  const heading = cmsPage?.title || defaultTitles[mode];
  const getSection = (id: string) =>
    cmsPage?.sections.find((s) => s.id === id);

  const proprieteSec = getSection('propriete');
  const cadreSec = getSection('cadre');
  const finalitesSec = getSection('finalites');
  const necessairesSec = getSection('necessaires');
  const nonEssentielsSec = getSection('non-essentiels');

  return (
    <div className="bg-white">
      <SeoHead
        title={cmsPage?.seoTitle || `${heading} — ALLIAGE`}
        description={
          cmsPage?.seoDescription ||
          `${heading} du portail institutionnel alliage.net.`
        }
        canonicalPath={canonicalPath}
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-14 lg:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A5060]">
          Informations réglementaires
        </p>
        <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl font-semibold text-[#090C14] sm:text-4xl">
          {heading}
        </h1>
        {cmsPage?.subtitle && (
          <p className="mt-3 text-sm leading-relaxed text-[#4A5060]">
            {cmsPage.subtitle}
          </p>
        )}

        <div className="mt-7 sm:mt-10 space-y-6 sm:space-y-8 border-t border-slate-200 pt-6 sm:pt-8 text-sm leading-relaxed text-[#1E2430]">
          {mode === 'mentions' && (
            <>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  Éditeur du site
                </h2>
                <p className="mt-2 text-[#4A5060]">
                  Le portail <strong>alliage.net</strong> est édité par le
                  réseau <strong>{data.siteSettings.brandName}</strong>.
                  <br />
                  Directeur de la publication :{' '}
                  <strong>{data.siteSettings.publicationDirector}</strong>.
                  <br />
                  Courriel : {data.siteSettings.contactEmail}
                  <br />
                  Téléphone : {data.siteSettings.phone}
                </p>
              </section>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  Hébergement
                </h2>
                <p className="mt-2 text-[#4A5060]">
                  Hébergeur : {data.siteSettings.hostInfo}.
                </p>
              </section>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  {proprieteSec?.heading || 'Propriété intellectuelle'}
                </h2>
                <p className="mt-2 whitespace-pre-line text-[#4A5060]">
                  {proprieteSec?.body ||
                    'Les textes, communiqués, photographies officielles et éléments de la marque ALLIAGE sont protégés par les dispositions applicables en matière de propriété intellectuelle en France et au Maroc. Toute reproduction non autorisée est interdite, à l’exception des ressources mises à disposition dans l’Espace presse pour un usage éditorial.'}
                </p>
              </section>
            </>
          )}

          {mode === 'privacy' && (
            <>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  {cadreSec?.heading || 'Cadre juridique applicable'}
                </h2>
                <p className="mt-2 whitespace-pre-line text-[#4A5060]">
                  {cadreSec?.body ||
                    'ALLIAGE traite les données personnelles recueillies sur son portail dans le respect du Règlement Général sur la Protection des Données (RGPD — UE 2016/679) et de la loi marocaine n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel.'}
                </p>
              </section>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  {finalitesSec?.heading || 'Finalités par formulaire'}
                </h2>
                {finalitesSec?.body ? (
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-[#4A5060]">
                    {finalitesSec.body
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                  </ul>
                ) : (
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-[#4A5060]">
                    <li>
                      <strong>Formulaire de contact :</strong> réponse aux
                      sollicitations institutionnelles ou demandes d’information.
                    </li>
                    <li>
                      <strong>Candidatures (« Rejoindre ALLIAGE ») :</strong>{' '}
                      instruction confidentielle des candidatures par le comité
                      d’examen du réseau.
                    </li>
                    <li>
                      <strong>Propositions (« L’Almanach ») :</strong> examen
                      éditorial et suivi. Votre adresse e-mail reste strictement
                      confidentielle et n’est jamais publiée. Seuls votre prénom
                      et votre ville peuvent figurer en cas de consentement
                      explicite.
                    </li>
                    <li>
                      <strong>Lettre d’information :</strong> envoi des
                      actualités éditoriales et annonces d’ALLIAGE sur la base de
                      votre consentement révocable à tout moment.
                    </li>
                  </ul>
                )}
              </section>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  Vos droits
                </h2>
                <p className="mt-2 text-[#4A5060]">
                  Vous disposez d’un droit d’accès, de rectification,
                  d’opposition et de suppression de vos données en écrivant à{' '}
                  <a
                    href={`mailto:${data.siteSettings.contactEmail}`}
                    className="underline text-[#074FA9] break-all"
                  >
                    {data.siteSettings.contactEmail}
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {mode === 'cookies' && (
            <>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  {necessairesSec?.heading || 'Traceurs strictement nécessaires'}
                </h2>
                <p className="mt-2 whitespace-pre-line text-[#4A5060]">
                  {necessairesSec?.body ||
                    'Ces cookies garantissent la sécurité du site, l’authentification des administrateurs et la mémorisation de vos préférences de confidentialité. Ils sont dispensés de consentement préalable.'}
                </p>
              </section>
              <section>
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  {nonEssentielsSec?.heading ||
                    'Traceurs non essentiels soumis à consentement'}
                </h2>
                <p className="mt-2 whitespace-pre-line text-[#4A5060]">
                  {nonEssentielsSec?.body ||
                    'Aucun outil de mesure d’audience ou traceur non essentiel n’est chargé avant votre acceptation explicite via le gestionnaire de consentement.'}
                </p>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="mt-4 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#053B80]"
                >
                  Modifier mes choix de cookies
                </button>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
