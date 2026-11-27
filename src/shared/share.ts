export interface ShareTargets {
  linkedin: string;
  whatsapp: string;
  facebook: string;
}

export function buildShareUrls(url: string, title: string): ShareTargets {
  const encodedUrl = encodeURIComponent(url);
  const encodedWhatsapp = encodeURIComponent(`${title} — ${url}`);

  return {
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedWhatsapp}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
  };
}
