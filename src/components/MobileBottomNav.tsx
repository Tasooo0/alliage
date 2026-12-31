import { BookOpen, Compass, Home, Newspaper, Users } from 'lucide-react';
import { getUiLabels, type SupportedLocale } from '../i18n/locale';

interface MobileBottomNavProps {
  currentPath: string;
  locale: SupportedLocale;
  onNavigate: (to: string) => void;
}

export function MobileBottomNav({
  currentPath,
  locale,
  onNavigate,
}: MobileBottomNavProps) {
  const labels = getUiLabels(locale);

  const tabs = [
    { label: labels.nav.home, path: '/', icon: Home },
    { label: 'Actions', path: '/nos-actions', icon: Compass },
    { label: labels.nav.news, path: '/actualites', icon: Newspaper },
    { label: 'Almanach', path: '/almanach', icon: BookOpen },
    { label: 'Réseau', path: '/le-reseau', icon: Users },
  ];

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  return (
    <nav
      aria-label="Navigation rapide mobile"
      className="fixed inset-x-0 bottom-0 z-30 grid h-[52px] grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_-4px_16px_rgba(9,12,20,0.06)] md:hidden pb-safe"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab.path);
        return (
          <a
            key={tab.path}
            href={tab.path}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(tab.path);
            }}
            aria-current={active ? 'page' : undefined}
            className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-none transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#074FA9] ${
              active
                ? 'font-semibold text-[#074FA9] bg-[#F7F8FA]'
                : 'font-medium text-[#4A5060] hover:text-[#090C14]'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-0 h-[2px] bg-[#074FA9]"
              />
            )}
            <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full tracking-tight">
              {tab.label}
            </span>
          </a>
        );
      })}
    </nav>
  );
}
