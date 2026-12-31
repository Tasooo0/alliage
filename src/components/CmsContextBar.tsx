import { ArrowUpRight, FileEdit, LayoutDashboard } from 'lucide-react';
import {
  buildAdminUrl,
  resolveAdminTargetForPublicPath,
  resolvePageEditorForPublicPath,
} from '../shared/cmsLinks';
import type { AdminUser, PublicBootstrapData } from '../shared/types';
import { canAccessAdminModule } from '../shared/validation';

interface CmsContextBarProps {
  user: AdminUser | null;
  cleanPath: string;
  search: string;
  data: PublicBootstrapData;
  onNavigate: (to: string) => void;
}

export function CmsContextBar({
  user,
  cleanPath,
  search,
  data,
  onNavigate,
}: CmsContextBarProps) {
  if (!user) return null;

  const primaryTarget = resolveAdminTargetForPublicPath(cleanPath, search, data);
  const pageTarget = resolvePageEditorForPublicPath(cleanPath, data);

  const canEditPrimary = canAccessAdminModule(user.role, primaryTarget.moduleId);
  const canEditPage =
    pageTarget &&
    canAccessAdminModule(user.role, 'pages') &&
    (primaryTarget.moduleId !== 'pages' ||
      primaryTarget.itemId !== pageTarget.itemId);

  const handleLink = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <div
      role="region"
      aria-label="Barre contextuelle Espace administratif et CMS"
      className="border-b border-slate-800 bg-[#090C14] text-white"
    >
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 px-3.5 py-2 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span
            className="inline-block h-2 w-2 shrink-0 bg-[#058F37]"
            aria-hidden="true"
          />
          <span className="font-semibold tracking-wide text-white whitespace-nowrap">
            Espace administratif &amp; CMS
          </span>
          <span className="hidden sm:inline text-slate-400" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline truncate text-slate-300">
            {user.name} ({user.role})
          </span>
        </div>

        <div className="-mx-3.5 px-3.5 flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 sm:mx-0 sm:px-0 sm:flex-wrap">
          {canEditPrimary && (
            <a
              href={buildAdminUrl(primaryTarget.moduleId, primaryTarget.itemId)}
              onClick={(e) =>
                handleLink(
                  e,
                  buildAdminUrl(primaryTarget.moduleId, primaryTarget.itemId)
                )
              }
              className="inline-flex min-h-[44px] sm:min-h-[34px] shrink-0 whitespace-nowrap items-center gap-1.5 bg-[#074FA9] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#053B80]"
            >
              <FileEdit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{primaryTarget.label}</span>
            </a>
          )}

          {canEditPage && pageTarget && (
            <a
              href={buildAdminUrl('pages', pageTarget.itemId)}
              onClick={(e) =>
                handleLink(e, buildAdminUrl('pages', pageTarget.itemId))
              }
              className="inline-flex min-h-[44px] sm:min-h-[34px] shrink-0 whitespace-nowrap items-center gap-1.5 border border-white/25 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/50 hover:bg-white/10 hover:text-white"
            >
              <span>Textes &amp; SEO de page</span>
            </a>
          )}

          <a
            href="/admin"
            onClick={(e) => handleLink(e, '/admin')}
            className="inline-flex min-h-[44px] sm:min-h-[34px] shrink-0 whitespace-nowrap items-center gap-1.5 border border-white/25 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/50 hover:bg-white/10"
          >
            <LayoutDashboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Tableau de bord</span>
            <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
