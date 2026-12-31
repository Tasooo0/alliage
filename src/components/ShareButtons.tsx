import { Check, Copy, Share2 } from 'lucide-react';
import { useState } from 'react';
import { copyTextToClipboard } from '../lib/clipboard';
import { buildShareUrls } from '../shared/share';

interface ShareButtonsProps {
  url: string;
  title: string;
  label?: string;
  includeFacebook?: boolean;
  includeCopy?: boolean;
  compact?: boolean;
}

export function LinkedInIcon({
  className = 'h-3.5 w-3.5',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.75"
        y="1.75"
        width="12.5"
        height="12.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M5 7.2V11.2M5 4.9V5.1M7.8 11.2V7.2M7.8 8.6C7.8 7.7 8.4 7.1 9.4 7.1C10.4 7.1 11 7.7 11 8.8V11.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FacebookIcon({
  className = 'h-3.5 w-3.5',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.75"
        y="1.75"
        width="12.5"
        height="12.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M9.75 14.25V9.25H11.5L11.8 7.25H9.75V6C9.75 5.42 9.93 5 10.8 5H11.9V3.25C11.7 3.22 11.05 3.15 10.35 3.15C8.82 3.15 7.75 4.08 7.75 5.8V7.25H6V9.25H7.75V14.25"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WhatsAppIcon({
  className = 'h-3.5 w-3.5',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 2C4.686 2 2 4.585 2 7.773C2 8.95 2.368 10.045 2.996 10.958L2.25 13.75L5.16 12.987C6.012 13.347 6.98 13.546 8 13.546C11.314 13.546 14 10.961 14 7.773C14 4.585 11.314 2 8 2Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.25 5.65C6.45 5.65 6.62 5.95 6.72 6.25C6.8 6.5 6.85 6.68 6.7 6.86L6.42 7.18C6.75 7.82 7.28 8.35 7.92 8.68L8.24 8.4C8.42 8.25 8.6 8.3 8.85 8.38C9.15 8.48 9.45 8.65 9.45 8.85C9.45 9.35 9.05 9.85 8.5 9.85C7.1 9.85 5.25 8 5.25 6.6C5.25 6.05 5.75 5.65 6.25 5.65Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShareButtons({
  url,
  title,
  label = 'Partager',
  includeFacebook = true,
  includeCopy = true,
  compact = false,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const targets = buildShareUrls(url, title);
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // User dismissed native share sheet
    }
  };

  if (compact) {
    return (
      <div
        className="flex flex-nowrap items-center gap-x-2.5 sm:gap-x-3.5 overflow-x-auto no-scrollbar text-[11px] text-[#4A5060]"
        aria-label={`Partager ${title}`}
      >
        <span className="inline-flex shrink-0 items-center gap-1 uppercase tracking-wider font-medium">
          <Share2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
          <span className="hidden min-[390px]:inline">{label}</span>
        </span>
        <a
          href={targets.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Partager « ${title} » sur LinkedIn`}
          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-medium text-[#090C14] hover:text-[#074FA9] transition-colors whitespace-nowrap shrink-0 px-1 sm:px-0 py-1.5 sm:py-0.5"
        >
          <LinkedInIcon className="h-3.5 w-3.5" />
          <span>LinkedIn</span>
        </a>
        {includeFacebook && (
          <a
            href={targets.facebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Partager « ${title} » sur Facebook`}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-medium text-[#090C14] hover:text-[#074FA9] transition-colors whitespace-nowrap shrink-0 px-1 sm:px-0 py-1.5 sm:py-0.5"
          >
            <FacebookIcon className="h-3.5 w-3.5" />
            <span>Facebook</span>
          </a>
        )}
        <a
          href={targets.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Partager « ${title} » sur WhatsApp`}
          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-medium text-[#090C14] hover:text-[#04762D] transition-colors whitespace-nowrap shrink-0 px-1 sm:px-0 py-1.5 sm:py-0.5"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" />
          <span>WhatsApp</span>
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </span>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="col-span-2 sm:col-span-1 sm:hidden inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#074FA9] bg-[#F7F8FA] px-3.5 py-2 text-xs font-semibold text-[#074FA9] transition-colors hover:bg-[#074FA9] hover:text-white whitespace-nowrap shrink-0"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Partager via l’appareil</span>
          </button>
        )}
        <a
          href={targets.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Partager « ${title} » sur LinkedIn`}
          className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#090C14] transition-colors hover:border-[#074FA9] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap shrink-0"
        >
          <LinkedInIcon className="h-3.5 w-3.5" />
          <span>LinkedIn</span>
        </a>
        {includeFacebook && (
          <a
            href={targets.facebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Partager « ${title} » sur Facebook`}
            className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#090C14] transition-colors hover:border-[#074FA9] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap shrink-0"
          >
            <FacebookIcon className="h-3.5 w-3.5" />
            <span>Facebook</span>
          </a>
        )}
        <a
          href={targets.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Partager « ${title} » sur WhatsApp`}
          className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#090C14] transition-colors hover:border-[#058F37] hover:text-[#04762D] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap shrink-0"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" />
          <span>WhatsApp</span>
        </a>
        {includeCopy && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-1.5 border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#090C14] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#04762D]" aria-hidden="true" />
                Lien copié
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copier le lien
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
