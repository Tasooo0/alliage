import {
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import {
  CHARTE_GRAPHIQUE_HTML_URL,
  type PressPhotoAsset,
} from '../data/pressBrandKit';

interface CharteModalProps {
  open: boolean;
  onClose: () => void;
}

export function CharteGraphiqueModal({ open, onClose }: CharteModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Charte graphique officielle ALLIAGE — 20 planches A4"
      className="fixed inset-0 z-[70] flex flex-col bg-[#17191D]/95"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#17191D] px-4 py-3 text-white sm:px-6">
        <div className="min-w-0">
          <p className="font-['Spline_Sans_Mono',monospace] text-[10.5px] uppercase tracking-[0.16em] text-[#C6C6CB] truncate">
            ALLIAGE · Édition 2026 · V1.0
          </p>
          <h2 className="font-serif text-base font-semibold leading-tight sm:text-lg truncate">
            Charte graphique officielle (20 planches A4)
          </h2>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la charte graphique"
            className="inline-flex h-[38px] w-[38px] items-center justify-center border border-white/20 bg-white/5 text-white transition-colors hover:bg-white hover:text-[#17191D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden bg-[#E8E8E5]">
        <iframe
          src={CHARTE_GRAPHIQUE_HTML_URL}
          title="Charte graphique officielle ALLIAGE — 20 planches A4"
          className="h-full w-full border-0 bg-[#E8E8E5]"
        />
      </div>
    </div>
  );
}

interface PhotoLightboxProps {
  photos: PressPhotoAsset[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function PressPhotoLightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}: PhotoLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, onChangeIndex, onClose, photos.length]);

  if (activeIndex === null || !photos[activeIndex]) return null;
  const photo = photos[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Aperçu photo : ${photo.title}`}
      className="fixed inset-0 z-[70] flex flex-col bg-[#17191D]/95 p-3 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3 pb-3 text-white">
        <p className="font-['Spline_Sans_Mono',monospace] text-xs uppercase tracking-[0.14em] text-[#C6C6CB] tabular-nums">
          {String(activeIndex + 1).padStart(2, '0')} /{' '}
          {String(photos.length).padStart(2, '0')} · {photo.formatLabel} ·{' '}
          {photo.location}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer l’aperçu photo"
          className="inline-flex h-[38px] w-[38px] items-center justify-center border border-white/25 bg-white/10 text-white hover:bg-white hover:text-[#17191D]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <button
          type="button"
          onClick={() =>
            onChangeIndex((activeIndex - 1 + photos.length) % photos.length)
          }
          aria-label="Photo précédente"
          className="absolute left-0 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/20 bg-[#17191D]/80 text-white hover:bg-white hover:text-[#17191D] sm:left-2"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <img
          src={photo.url}
          alt={photo.alt}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full border border-white/10 bg-white object-contain"
        />

        <button
          type="button"
          onClick={() => onChangeIndex((activeIndex + 1) % photos.length)}
          aria-label="Photo suivante"
          className="absolute right-0 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/20 bg-[#17191D]/80 text-white hover:bg-white hover:text-[#17191D] sm:right-2"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-1 border-t border-white/15 pt-3 text-white sm:flex-row sm:items-center sm:justify-between">
        <p className="font-serif text-base font-medium sm:text-lg">
          {photo.title}
        </p>
        <p className="text-xs text-[#C6C6CB]">{photo.credit}</p>
      </div>
    </div>
  );
}
