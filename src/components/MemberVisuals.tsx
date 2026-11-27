import {
  Award,
  BadgeCheck,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  Landmark,
  MapPin,
  Palette,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  ActionDomainId,
  Member,
  MemberCategory,
} from '../shared/types';

export function DomainIcon({
  domainId,
  className = 'h-3.5 w-3.5',
}: {
  domainId?: ActionDomainId | string;
  className?: string;
}) {
  switch (domainId) {
    case 'culture':
      return <Palette className={className} aria-hidden="true" />;
    case 'sport':
      return <Trophy className={className} aria-hidden="true" />;
    case 'jeunesse':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'emploi':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'associatif':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'citoyennete':
      return <Landmark className={className} aria-hidden="true" />;
    case 'social':
      return <Users className={className} aria-hidden="true" />;
    case 'sante':
      return <Stethoscope className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export function MemberRoleIcon({
  category,
  className = 'h-3.5 w-3.5',
}: {
  category: MemberCategory;
  className?: string;
}) {
  switch (category) {
    case "Président d'honneur":
      return <Award className={className} aria-hidden="true" />;
    case 'Fondateur':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'Membre actif':
      return <BadgeCheck className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function getInitials(fullName: string): string {
  return fullName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

interface MemberCardHeaderProps {
  member: Member;
  domainName?: string;
}

/**
 * Architectural studio-framed portrait banner used on Network directory & HomePage member cards.
 * Uses a slate-navy radial backdrop so dark studio headshots blend naturally with crisp icons.
 */
export function MemberCardHeader({ member, domainName }: MemberCardHeaderProps) {
  return (
    <div className="relative overflow-hidden border-b border-slate-200 bg-[radial-gradient(circle_at_22%_30%,#1E293B_0%,#0F172A_58%,#090C14_100%)]">
      {/* Tricolor hairline */}
      <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
        <span className="bg-[#058F37]" />
        <span className="bg-[#E10407]" />
        <span className="bg-[#074FA9]" />
      </div>

      {/* Subtle architectural grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative flex items-center justify-between gap-3 sm:gap-4 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="relative shrink-0">
          {member.photoUrl ? (
            <div className="h-16 w-16 sm:h-[74px] sm:w-[74px] overflow-hidden rounded-full border-2 border-white/30 bg-[#0F172A] shadow-lg ring-4 ring-white/[0.06]">
              <img
                src={member.photoUrl}
                alt={member.fullName}
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.06] object-cover object-top transition-transform duration-300 group-hover:scale-[1.1]"
              />
            </div>
          ) : (
            <div className="flex h-16 w-16 sm:h-[74px] sm:w-[74px] flex-col items-center justify-center rounded-full border-2 border-white/30 bg-white/[0.06] text-white shadow-lg ring-4 ring-white/[0.06]">
              <span className="font-serif text-lg sm:text-xl font-semibold tracking-wide">
                {getInitials(member.fullName)}
              </span>
              <span className="mt-0.5 text-[8px] uppercase tracking-[0.2em] text-slate-300">
                ALLIAGE
              </span>
            </div>
          )}
          {member.verified && (
            <span
              title="Membre vérifié ALLIAGE"
              className="absolute -bottom-0.5 -right-0.5 inline-flex h-5 w-5 items-center justify-center border border-white/50 bg-[#074FA9] text-white shadow-sm"
            >
              <BadgeCheck className="h-3 w-3" aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 text-right space-y-1.5">
          <div className="inline-flex items-center justify-end gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
            <MemberRoleIcon
              category={member.category}
              className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]"
            />
            <span className="truncate">{member.category}</span>
          </div>

          {domainName && (
            <div className="flex items-center justify-end gap-1.5 text-xs text-slate-300">
              <DomainIcon
                domainId={member.domainId}
                className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]"
              />
              <span className="truncate">{domainName}</span>
            </div>
          )}

          {member.city && (
            <div className="flex items-center justify-end gap-1 text-[11px] text-slate-400">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{member.city}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Full-size studio portrait showcase for the individual member detail page (/le-reseau/:slug).
 */
export function MemberDetailPortrait({ member }: { member: Member }) {
  return (
    <div className="overflow-hidden border border-slate-200 bg-white">
      <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
        <span className="bg-[#058F37]" />
        <span className="bg-[#E10407]" />
        <span className="bg-[#074FA9]" />
      </div>

      <div className="relative bg-[radial-gradient(circle_at_50%_38%,#24344D_0%,#0F172A_62%,#090C14_100%)] p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {member.photoUrl ? (
          <div className="relative mx-auto aspect-square w-full max-w-[200px] sm:max-w-[260px] overflow-hidden rounded-full border-2 border-white/30 bg-[#0F172A] shadow-2xl ring-8 ring-white/[0.06]">
            <img
              src={member.photoUrl}
              alt={member.fullName}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.06] object-cover object-top"
            />
          </div>
        ) : (
          <div className="relative mx-auto flex aspect-square w-full max-w-[200px] sm:max-w-[260px] flex-col items-center justify-center rounded-full border-2 border-white/30 bg-white/[0.05] p-5 sm:p-6 text-center text-white shadow-2xl ring-8 ring-white/[0.06]">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center border border-white/25 bg-white/10">
              <Award className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
            </div>
            <span className="font-serif text-4xl sm:text-5xl font-semibold tracking-wider">
              {getInitials(member.fullName)}
            </span>
            <span className="mt-3 text-[11px] uppercase tracking-[0.24em] text-slate-300">
              ALLIAGE · {member.city}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-[#F7F8FA] px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#090C14]">
          <BadgeCheck className="h-4 w-4 text-[#074FA9]" aria-hidden="true" />
          <span>Profil officiel ALLIAGE</span>
        </span>
        <span className="text-[11px] font-medium text-[#4A5060]">
          {member.category}
        </span>
      </div>
    </div>
  );
}
