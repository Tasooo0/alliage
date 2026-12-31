import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getUiLabels, type SupportedLocale } from '../i18n/locale';
import { searchAlliageContent } from '../shared/search';
import type { PublicBootstrapData } from '../shared/types';

interface GlobalSearchModalProps {
  open: boolean;
  data: PublicBootstrapData;
  locale: SupportedLocale;
  onClose: () => void;
  onNavigate: (to: string) => void;
}

export function GlobalSearchModal({
  open,
  data,
  locale,
  onClose,
  onNavigate,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const labels = getUiLabels(locale);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const bundle = useMemo(
    () => searchAlliageContent(data, query),
    [data, query]
  );

  if (!open) return null;

  const handleSelect = (url: string) => {
    onClose();
    onNavigate(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#090C14]/55 px-3 sm:px-4 pt-4 sm:pt-16 pb-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={labels.search.triggerLabel}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-2xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-6rem)] flex-col border border-slate-300 bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3 border-b border-slate-200 px-3.5 py-3 sm:px-5">
          <Search className="h-4 w-4 shrink-0 text-[#074FA9]" aria-hidden="true" />
          <label htmlFor="global-site-search" className="sr-only">
            {labels.search.triggerLabel}
          </label>
          <input
            ref={inputRef}
            id="global-site-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.search.placeholder}
            className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base sm:text-sm text-[#090C14] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.search.close}
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center border border-slate-200 text-[#4A5060] hover:bg-[#F7F8FA] hover:text-[#090C14]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {query.trim().length < 2 ? (
            <div>
              <p className="text-xs text-[#4A5060]">{labels.search.emptyPrompt}</p>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-widest text-[#4A5060]">
                {labels.search.quickAccess}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { label: labels.nav.about, to: '/a-propos' },
                  { label: labels.nav.actions, to: '/nos-actions' },
                  { label: labels.nav.almanach, to: '/almanach' },
                  { label: labels.nav.network, to: '/le-reseau' },
                  { label: labels.nav.events, to: '/evenements' },
                  { label: labels.nav.news, to: '/actualites' },
                  { label: labels.nav.press, to: '/espace-presse' },
                  { label: labels.nav.contact, to: '/contact' },
                  { label: labels.nav.join, to: '/rejoindre' },
                  { label: labels.nav.adminMobile, to: '/admin' },
                ].map((q) => (
                  <button
                    key={q.to}
                    type="button"
                    onClick={() => handleSelect(q.to)}
                    className="flex min-h-[44px] items-center justify-between border border-slate-200 bg-[#F7F8FA] px-3.5 py-2 text-left text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    <span>{q.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ) : bundle.total === 0 ? (
            <p className="py-8 text-center text-sm text-[#4A5060]">
              {labels.search.noResults}
            </p>
          ) : (
            <div>
              <p className="mb-3 text-xs font-medium text-[#4A5060]">
                {labels.search.resultsCount(bundle.total)}
              </p>
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {bundle.items.slice(0, 18).map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      onClick={(e) => {
                        e.preventDefault();
                        handleSelect(item.url);
                      }}
                      className="flex items-start justify-between gap-4 py-3.5 hover:bg-[#F7F8FA] px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#074FA9]">
                          {item.typeLabel}
                        </p>
                        <p className="mt-0.5 font-serif text-base font-semibold text-[#090C14]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[#4A5060]">
                          {item.subtitle}
                        </p>
                      </div>
                      <ArrowRight
                        className="mt-1 h-4 w-4 shrink-0 text-[#4A5060]"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
