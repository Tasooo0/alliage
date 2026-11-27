import { useCallback, useEffect, useState } from 'react';
import { extractCleanPath } from '../shared/search';

export function scrollToHashElement(rawHash: string): boolean {
  const id = rawHash.replace(/^#/, '').trim();
  if (!id) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth' });
  return true;
}

export function useRouter(): {
  pathname: string;
  search: string;
  navigate: (to: string) => void;
} {
  const [locationState, setLocationState] = useState(() => ({
    pathname: extractCleanPath(window.location.pathname || '/'),
    search: window.location.search || '',
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: extractCleanPath(window.location.pathname || '/'),
        search: window.location.search || '',
      });
      if (window.location.hash) {
        setTimeout(() => scrollToHashElement(window.location.hash), 60);
      }
    };
    const onHashChange = () => {
      if (window.location.hash) {
        setTimeout(() => scrollToHashElement(window.location.hash), 30);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const navigate = useCallback((to: string) => {
    const [withoutHash, hash] = to.split('#');
    const qIdx = withoutHash.indexOf('?');
    const cleanPath = extractCleanPath(withoutHash || '/');
    const nextSearch = qIdx >= 0 ? withoutHash.slice(qIdx) : '';
    const currentFull = `${extractCleanPath(window.location.pathname || '/')}${window.location.search}${window.location.hash}`;
    const targetFull = `${cleanPath}${nextSearch}${hash ? `#${hash}` : ''}`;

    if (targetFull !== currentFull) {
      window.history.pushState({}, '', to);
      setLocationState({ pathname: cleanPath, search: nextSearch });
      if (!hash) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    }
    if (hash) {
      setTimeout(() => {
        scrollToHashElement(hash);
      }, 80);
    }
  }, []);

  return {
    pathname: locationState.pathname,
    search: locationState.search,
    navigate,
  };
}

export function usePathname(): [string, (to: string) => void] {
  const { pathname, navigate } = useRouter();
  return [pathname, navigate];
}
