import { useEffect, useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  caption?: string;
  priority?: boolean;
  zoomOnHover?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  caption,
  priority = false,
  zoomOnHover = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <figure className="w-full">
      <div
        className={`relative w-full overflow-hidden bg-[#EFF2F6] border border-slate-200/90 ${aspectClass} ${className}`}
      >
        {!failed && src ? (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out ${
              zoomOnHover ? 'group-hover:scale-[1.03]' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F7F8FA] to-[#E6EBF2] p-6 text-center">
            <span className="font-serif text-sm tracking-widest uppercase text-[#4A5060]">
              ALLIAGE
            </span>
            <span className="mt-2 max-w-xs text-xs text-[#4A5060]">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 text-xs italic text-[#4A5060] font-serif">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
