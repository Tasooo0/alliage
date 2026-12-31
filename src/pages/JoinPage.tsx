import { useState } from 'react';
import { SeoHead } from '../components/SeoHead';
import { apiPost } from '../lib/api';
import type { PublicBootstrapData } from '../shared/types';
import { validateApplicationInput } from '../shared/validation';

interface JoinPageProps {
  data: PublicBootstrapData;
  onNavigate: (to: string) => void;
}

export function JoinPage({ data, onNavigate }: JoinPageProps) {
  const page = data.pages.find((p) => p.slug === '/rejoindre');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [activity, setActivity] = useState('');
  const [expertise, setExpertise] = useState('');
  const [motivation, setMotivation] = useState('');
  const [contribution, setContribution] = useState('');
  const [availability, setAvailability] = useState('');
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitMessage(null);

    const check = validateApplicationInput({
      fullName,
      email,
      city,
      activity,
      expertise,
      motivation,
      contribution,
      availability,
      consentPrivacy,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await apiPost<{ ok: boolean; message: string }>(
        '/api/applications',
        {
          fullName,
          email,
          city,
          activity,
          expertise,
          motivation,
          contribution,
          availability,
          consentPrivacy,
          website_hp: honeypot,
        }
      );
      setSubmitMessage(res.message);
      setFullName('');
      setEmail('');
      setCity('');
      setActivity('');
      setExpertise('');
      setMotivation('');
      setContribution('');
      setAvailability('');
      setConsentPrivacy(false);
    } catch (err: unknown) {
      if (typeof err === 'object' && err && 'errors' in err) {
        setErrors((err as { errors: Record<string, string> }).errors);
      } else {
        setSubmitError(
          typeof err === 'object' && err && 'error' in err
            ? String((err as { error: string }).error)
            : 'Erreur lors de l’envoi de votre candidature.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <SeoHead
        title={page?.seoTitle || 'Rejoindre ALLIAGE'}
        description={
          page?.seoDescription ||
          'Déposez votre candidature pour intégrer les groupes de travail du réseau franco-marocain ALLIAGE.'
        }
        canonicalPath="/rejoindre"
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
            Candidature au réseau
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {page?.title || 'Rejoindre ALLIAGE'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-base leading-relaxed text-[#4A5060]">
            {page?.subtitle ||
              'Participer à ALLIAGE signifie s’impliquer dans un réseau actif de travail et de coopération entre le Maroc et la France. L’examen de chaque candidature est individuel.'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial guidance */}
          <div className="lg:col-span-5 space-y-8">
            {page?.sections.map((sec) => (
              <div key={sec.id} className="border-b border-slate-200 pb-6">
                <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                  {sec.heading}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A5060]">
                  {sec.body}
                </p>
              </div>
            ))}

            <div>
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Engagements attendus
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#4A5060]">
                <li>Respect strict de l’indépendance du réseau.</li>
                <li>
                  Contribution régulière à au moins un des {data.domains.length}{' '}
                  domaines d’action ou à l’instruction de L’Almanach.
                </li>
                <li>
                  Confidentialité des échanges internes et exigence de qualité
                  dans les réalisations portées avec le réseau.
                </li>
              </ul>
            </div>
          </div>

          {/* Application Form */}
          <div className="lg:col-span-7">
            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-8">
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Formulaire de candidature
              </h2>
              <p className="mt-2 text-sm text-[#4A5060]">
                Toutes les demandes sont examinées par le comité d’ALLIAGE.
                Aucune confirmation automatique n’est délivrée.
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
                      htmlFor="app-fullName"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Nom complet *
                    </label>
                    <input
                      id="app-fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.fullName}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="app-email"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Adresse e-mail *
                    </label>
                    <input
                      id="app-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="app-city"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Ville / Pays de résidence *
                    </label>
                    <input
                      id="app-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.city}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="app-activity"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Activité professionnelle *
                    </label>
                    <input
                      id="app-activity"
                      type="text"
                      value={activity}
                      onChange={(e) => setActivity(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.activity && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.activity}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="app-expertise"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Domaines d’expertise *
                    </label>
                    <input
                      id="app-expertise"
                      type="text"
                      value={expertise}
                      onChange={(e) => setExpertise(e.target.value)}
                      placeholder="Ex. Culture, Santé, Droit, Tech..."
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.expertise && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.expertise}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="app-availability"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Disponibilité estimée *
                    </label>
                    <input
                      id="app-availability"
                      type="text"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      placeholder="Ex. 2 à 4h / semaine"
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.availability && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.availability}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="app-motivation"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Motivations pour rejoindre ALLIAGE *
                  </label>
                  <textarea
                    id="app-motivation"
                    rows={4}
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  {errors.motivation && (
                    <p className="mt-1 text-xs text-[#C40406]">
                      {errors.motivation}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="app-contribution"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Contribution proposée au réseau *
                  </label>
                  <textarea
                    id="app-contribution"
                    rows={3}
                    value={contribution}
                    onChange={(e) => setContribution(e.target.value)}
                    className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  {errors.contribution && (
                    <p className="mt-1 text-xs text-[#C40406]">
                      {errors.contribution}
                    </p>
                  )}
                </div>

                <label className="flex min-h-[44px] py-1 items-start gap-2.5 text-xs text-[#4A5060] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPrivacy}
                    onChange={(e) => setConsentPrivacy(e.target.checked)}
                    className="mt-0.5 h-5 w-5 sm:h-4 sm:w-4 shrink-0 accent-[#074FA9]"
                  />
                  <span>
                    J’accepte que mes données soient traitées par ALLIAGE pour
                    l’étude de ma candidature conformément à la{' '}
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
                    (RGPD &amp; loi 09-08). *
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
                  className="min-h-[46px] w-full bg-[#074FA9] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#053B80] disabled:opacity-60"
                >
                  {submitting
                    ? 'Transmission en cours...'
                    : 'Déposer ma candidature'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
