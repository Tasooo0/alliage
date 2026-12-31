import { Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { SeoHead } from '../components/SeoHead';
import { apiPost } from '../lib/api';
import type { PublicBootstrapData } from '../shared/types';
import { validateContactInput } from '../shared/validation';

interface ContactPageProps {
  data: PublicBootstrapData;
  onNavigate: (to: string) => void;
}

export function ContactPage({ data, onNavigate }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const check = validateContactInput({
      name,
      email,
      subject,
      message,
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
        '/api/contact',
        {
          name,
          email,
          subject,
          message,
          consentPrivacy,
          website_hp: honeypot,
        }
      );
      setSuccessMsg(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setConsentPrivacy(false);
    } catch (err: unknown) {
      if (typeof err === 'object' && err && 'errors' in err) {
        setErrors((err as { errors: Record<string, string> }).errors);
      } else {
        setErrorMsg(
          typeof err === 'object' && err && 'error' in err
            ? String((err as { error: string }).error)
            : 'Impossible d’envoyer votre message pour le moment.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const contactPage = data.pages.find(
    (p) => p.id === 'page-contact' || p.slug === '/contact'
  );
  const contactEyebrow = contactPage?.sections.find((s) => s.id === 'eyebrow');

  return (
    <div className="bg-white">
      <SeoHead
        title={contactPage?.seoTitle || 'Contact — ALLIAGE'}
        description={
          contactPage?.seoDescription ||
          'Contactez le réseau ALLIAGE : coordonnées officielles, espace presse et formulaire de message direct.'
        }
        canonicalPath="/contact"
      />

      <section className="border-b border-slate-200 bg-[#F7F8FA]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
            {contactEyebrow?.heading || 'Échanges directs'}
          </p>
          <h1 className="mt-2.5 sm:mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#090C14] lg:text-5xl">
            {contactPage?.title || 'Contact'}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-2xl text-base leading-relaxed text-[#4A5060]">
            {contactPage?.subtitle ||
              'Pour toute question institutionnelle, proposition de partenariat ou demande média, écrivez directement à l’équipe d’ALLIAGE.'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5 space-y-5 sm:space-y-6">
            <div className="border border-slate-200 p-4 sm:p-6">
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Coordonnées officielles
              </h2>
              <div className="mt-4 space-y-3 text-sm text-[#090C14]">
                <a
                  href={`mailto:${data.siteSettings.contactEmail}`}
                  className="flex min-h-[44px] sm:min-h-0 items-center gap-2.5 hover:text-[#074FA9] break-all"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#4A5060]" />
                  <span>{data.siteSettings.contactEmail}</span>
                </a>
                <p className="flex items-center gap-2.5 tabular-nums">
                  <Phone className="h-4 w-4 text-[#4A5060]" />
                  <span dir="ltr" className="inline-block">
                    {data.siteSettings.phone}
                  </span>
                </p>
              </div>
            </div>

            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-6">
              <h2 className="font-serif text-xl font-semibold text-[#090C14]">
                Relations presse
              </h2>
              <p className="mt-2 text-sm text-[#4A5060]">
                Les communiqués, le logo officiel et le kit média sont
                disponibles dans notre{' '}
                <a
                  href="/espace-presse"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/espace-presse');
                  }}
                  className="font-medium text-[#074FA9] underline underline-offset-4"
                >
                  Espace presse
                </a>
                .
              </p>
              <p className="mt-3 text-xs text-[#4A5060]">
                Contact presse : {data.siteSettings.pressEmail}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-8">
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Envoyer un message
              </h2>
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
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      Nom *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-[#C40406]">
                        {errors.name}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#090C14]"
                    >
                      E-mail *
                    </label>
                    <input
                      id="contact-email"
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

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Objet *
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  {errors.subject && (
                    <p className="mt-1 text-xs text-[#C40406]">
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#090C14]"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-[#074FA9] focus:ring-2 focus:ring-[#074FA9]/15 focus:outline-none"
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs text-[#C40406]">
                      {errors.message}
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
                    J’accepte que mes informations soient traitées pour répondre
                    à ma demande conformément à la{' '}
                    <a
                      href="/politique-de-confidentialite"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/politique-de-confidentialite');
                      }}
                      className="underline text-[#090C14] hover:text-[#074FA9]"
                    >
                      politique de confidentialité
                    </a>
                    . *
                  </span>
                </label>
                {errors.consentPrivacy && (
                  <p className="text-xs text-[#C40406]">
                    {errors.consentPrivacy}
                  </p>
                )}

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[#C40406]">
                    {errorMsg}
                  </p>
                )}
                {successMsg && (
                  <div
                    role="status"
                    className="border border-[#058F37]/30 bg-white p-4 text-xs font-medium text-[#04762D]"
                  >
                    {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] w-full sm:w-auto bg-[#074FA9] px-6 py-3 text-sm font-medium text-white hover:bg-[#053B80] disabled:opacity-60"
                >
                  {submitting ? 'Envoi en cours...' : 'Envoyer le message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
