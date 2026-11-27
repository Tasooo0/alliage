import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copyTextToClipboard } from '../lib/clipboard';
import { buildShareUrls } from '../shared/share';
import { FacebookIcon, LinkedInIcon, WhatsAppIcon } from './ShareButtons';

interface FloatingShareToolbarProps {
  url: string;
  title: string;
  hasBottomBanner?: boolean;
}

export function FloatingShareToolbar({
  url,
  title,
  hasBottomBanner = false,
}: FloatingShareToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [scrolledEnough, setScrolledEnough] = useState(false);
  const targets = buildShareUrls(url, title);

  useEffect(() => {
    const onScroll = () => {
      setScrolledEnough(window.scrollY > 220);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setCopied(false);
    }
  };

  // Avoid double-stacking bottom chrome on mobile when the cookie banner is open
  const mobileDockVisibility = hasBottomBanner
    ? 'hidden md:flex xl:hidden'
    : scrolledEnough
      ? 'flex xl:hidden'
      : 'hidden md:flex xl:hidden';

  const tabletBottomOffset = hasBottomBanner ? 'md:bottom-[58px]' : 'md:bottom-5';

  return (
    <>
      {/* Desktop Left Vertical Floating Rail (xl: >= 1280px, completely clear of content width) */}
      <aside
        aria-label="Barre d’outils de partage social"
        className="fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 xl:flex flex-col border border-slate-200 bg-white/95 backdrop-blur-md shadow-xs"
      >
        <span className="border-b border-slate-200 bg-[#F7F8FA] px-2 py-1.5 text-center text-[9px] font-semibold uppercase tracking-[0.16em] text-[#4A5060]">
          Partager
        </span>
        <div className="flex flex-col divide-y divide-slate-100">
          <a
            href={targets.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            title="Partager sur LinkedIn"
            aria-label={`Partager « ${title} » sur LinkedIn`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] transition-colors hover:bg-[#F7F8FA] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
          >
            <LinkedInIcon className="h-4 w-4" />
          </a>
          <a
            href={targets.facebook}
            target="_blank"
            rel="noopener noreferrer"
            title="Partager sur Facebook"
            aria-label={`Partager « ${title} » sur Facebook`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] transition-colors hover:bg-[#F7F8FA] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
          >
            <FacebookIcon className="h-4 w-4" />
          </a>
          <a
            href={targets.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            title="Partager sur WhatsApp"
            aria-label={`Partager « ${title} » sur WhatsApp`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] transition-colors hover:bg-[#F7F8FA] hover:text-[#04762D] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
          >
            <WhatsAppIcon className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Lien copié' : 'Copier le lien'}
            aria-label={copied ? 'Lien copié' : `Copier le lien de « ${title} »`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] transition-colors hover:bg-[#F7F8FA] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#04762D]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Compact Floating Corner Share Dock on Mobile (once scrolled & clear of cookie bar) and Tablet */}
      <aside
        aria-label="Partage rapide"
        className={`fixed bottom-3 right-3 md:right-5 ${tabletBottomOffset} z-30 ${mobileDockVisibility} items-center border border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_10px_28px_-12px_rgba(9,12,20,0.22)] transition-all duration-150`}
      >
        <span className="hidden sm:inline-flex items-center px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4A5060] bg-[#F7F8FA] h-11 border-r border-slate-200">
          Partager
        </span>
        <div className="flex items-center divide-x divide-slate-100">
          <a
            href={targets.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Partager « ${title} » sur LinkedIn`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] hover:bg-[#F7F8FA] hover:text-[#074FA9]"
          >
            <LinkedInIcon className="h-4 w-4" />
          </a>
          <a
            href={targets.facebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Partager « ${title} » sur Facebook`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] hover:bg-[#F7F8FA] hover:text-[#074FA9]"
          >
            <FacebookIcon className="h-4 w-4" />
          </a>
          <a
            href={targets.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Partager « ${title} » sur WhatsApp`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] hover:bg-[#F7F8FA] hover:text-[#04762D]"
          >
            <WhatsAppIcon className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Lien copié' : `Copier le lien de « ${title} »`}
            className="flex h-11 w-11 items-center justify-center text-[#090C14] hover:bg-[#F7F8FA] hover:text-[#074FA9]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#04762D]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
