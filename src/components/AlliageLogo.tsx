export const OFFICIAL_LOGO_URL =
  '/assets/aistudio/alliage_logo__3__0756151d.png';

interface AlliageLogoProps {
  variant?: 'dark' | 'light';
  layout?: 'inline' | 'full' | 'mark';
  showMark?: boolean;
  className?: string;
}

/**
 * Exact bounding boxes measured from the transparent 7500x6000 (5:4) master asset
 * normalized to 1500x1200 coordinate space:
 * - Full lockup (emblem + wordmark + tagline): x=251..1249 (998), y=114..1086 (972)
 * - Tricolor A emblem only: x=427..1046 (619), y=114..707 (593), gap ends y=721
 * - Wordmark "Alliage" only: x=251..1249 (998), y=733..1036 (303), gaps y=721 & y=1044
 */
export function AlliageLogo({
  variant = 'dark',
  layout = 'inline',
  showMark = true,
  className = '',
}: AlliageLogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#081123]';

  if (layout === 'mark') {
    return (
      <span
        className={`relative inline-block overflow-hidden select-none shrink-0 ${className || 'h-9 w-9'}`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Emblème officiel ALLIAGE"
          referrerPolicy="no-referrer"
          className="absolute max-w-none pointer-events-none"
          style={{
            width: '213.2%',
            height: 'auto',
            left: '-54.68%',
            top: '-8.35%',
            clipPath: 'inset(0 0 39.8% 0)',
          }}
        />
      </span>
    );
  }

  if (layout === 'full') {
    return (
      <div
        className={`relative inline-flex items-center justify-center overflow-hidden select-none ${className}`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Logo officiel ALLIAGE — Deux Nations. Une Ambition."
          referrerPolicy="no-referrer"
          className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            width: '134%',
            height: 'auto',
          }}
        />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 sm:gap-2 select-none ${className}`}>
      {showMark && (
        <span
          className="relative inline-block h-8 w-8 lg:h-9 lg:w-9 overflow-hidden shrink-0"
          aria-hidden="true"
        >
          <img
            src={OFFICIAL_LOGO_URL}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute max-w-none pointer-events-none"
            style={{
              width: '218%',
              height: 'auto',
              left: '-57.04%',
              top: '-10.27%',
              clipPath: 'inset(0 0 39.8% 0)',
            }}
          />
        </span>
      )}
      {variant === 'dark' ? (
        <span
          className="relative inline-block h-[21px] sm:h-[23px] lg:h-[25px] overflow-hidden shrink-0 translate-y-[1.5px]"
          style={{ aspectRatio: '998 / 303' }}
        >
          <img
            src={OFFICIAL_LOGO_URL}
            alt="Alliage"
            referrerPolicy="no-referrer"
            className="absolute max-w-none pointer-events-none"
            style={{
              width: '150.3%',
              height: 'auto',
              left: '-25.15%',
              top: '-241.91%',
              clipPath: 'inset(60.1% 0 13.0% 0)',
            }}
          />
        </span>
      ) : (
        <span
          className={`font-serif text-[21px] sm:text-[23px] font-medium tracking-[0.02em] leading-none ${textColor}`}
        >
          Alliage
        </span>
      )}
    </span>
  );
}

export const OFFICIAL_ALLIAGE_SVG = `<svg width="260" height="72" viewBox="0 0 260 72" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="260" height="72" fill="#FFFFFF"/>
  <!-- Right leg (red) drawn behind curved blue crossbar -->
  <path d="M36 12L54 52" stroke="#E40206" stroke-width="6.2" stroke-linecap="round"/>
  <!-- Left leg (green) meeting apex cleanly -->
  <path d="M18 52L36 12" stroke="#018832" stroke-width="6.2" stroke-linecap="round"/>
  <!-- Curved blue crossbar arching across red leg -->
  <path d="M20.5 49.5C29 41.5 42 36.2 57.5 34" stroke="#0242B8" stroke-width="6.2" stroke-linecap="round"/>
  <text x="74" y="42" fill="#081123" font-family="Georgia, 'Playfair Display', serif" font-size="31" font-weight="500" letter-spacing="0.4">Alliage</text>
  <text x="75" y="56" fill="#081123" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="6.8" font-weight="500" letter-spacing="1.75">DEUX NATIONS - UNE AMBITION</text>
</svg>`;
