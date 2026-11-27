export const OFFICIAL_LOGO_URL =
  '/assets/aistudio/Logo_Rose_Illustration_Mains_Ongles__1__dd8cd483.png';

interface AlliageLogoProps {
  variant?: 'dark' | 'light';
  layout?: 'inline' | 'full';
  showMark?: boolean;
  className?: string;
}

export function AlliageLogo({
  variant = 'dark',
  layout = 'inline',
  showMark = true,
  className = '',
}: AlliageLogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#090C14]';

  if (layout === 'full') {
    return (
      <div
        className={`inline-flex items-center justify-center overflow-hidden bg-white select-none ${className}`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Logo officiel ALLIAGE — Deux Nations. Une Ambition."
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain scale-[1.52]"
        />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {showMark && (
        <span
          className="relative inline-block h-9 w-9 overflow-hidden bg-white shrink-0 rounded-[2px]"
          aria-hidden="true"
        >
          <img
            src={OFFICIAL_LOGO_URL}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute left-1/2 max-w-none -translate-x-1/2"
            style={{
              width: '256%',
              height: '256%',
              top: '-45.5%',
            }}
          />
        </span>
      )}
      <span
        className={`font-serif text-[22px] font-medium tracking-[0.02em] leading-none ${textColor}`}
      >
        Alliage
      </span>
    </span>
  );
}

export const OFFICIAL_ALLIAGE_SVG = `<svg width="240" height="64" viewBox="0 0 240 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="240" height="64" fill="#FFFFFF"/>
  <path d="M22 46L34 14" stroke="#058F37" stroke-width="5.2" stroke-linecap="round"/>
  <path d="M34 14L46 46" stroke="#E10407" stroke-width="5.2" stroke-linecap="round"/>
  <path d="M24 44C30 37 38 33 48 31" stroke="#074FA9" stroke-width="5.2" stroke-linecap="round"/>
  <text x="64" y="39" fill="#090C14" font-family="Georgia, serif" font-size="28" font-weight="500" letter-spacing="0.5">Alliage</text>
  <text x="64" y="52" fill="#090C14" font-family="sans-serif" font-size="7.2" letter-spacing="1.8">DEUX NATIONS - UNE AMBITION</text>
</svg>`;
