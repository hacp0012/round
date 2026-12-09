import React from 'react';
import { Eye } from 'lucide-react';

interface RoundVisualCardProps {
  variant: 'lime' | 'dark';
  title: string;
  subtitle: string;
  bottomMeta: string;
  badgeText?: string;
  logoUrl?: string;
  onAction: () => void;
  actionLabel?: string;
  compact?: boolean;
}

export const RoundVisualCard: React.FC<RoundVisualCardProps> = ({
  variant,
  title,
  subtitle,
  bottomMeta,
  badgeText,
  logoUrl,
  onAction,
  actionLabel = 'Détails',
  compact = false,
}) => {
  const isLime = variant === 'lime';

  return (
    <div
      onClick={onAction}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAction();
        }
      }}
      className={`relative overflow-hidden rounded-[22px] sm:rounded-[26px] select-none cursor-pointer transition-transform duration-200 active:scale-[0.985] ${
        compact
          ? 'p-3.5 sm:p-4 min-h-[132px] sm:min-h-[148px]'
          : 'p-4 sm:p-5 min-h-[158px] sm:min-h-[180px]'
      } flex flex-col justify-between ${
        isLime
          ? 'bg-[#c9f158] text-[#202020]'
          : 'bg-[#202020] dark:bg-[#232328] text-white'
      }`}
    >
      {/* Signature background graphic pattern inspired by the user's reference models */}
      {isLime ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 flex flex-col justify-center gap-0.5 -rotate-12 opacity-[0.14] text-[#4d6605] font-bold text-[26px] leading-[1.05] tracking-tight whitespace-nowrap"
        >
          <span>ROUND.ROUND.ROUND.ROUND.</span>
          <span>.ROUND.ROUND.ROUND.ROUND</span>
          <span>ROUND.ROUND.ROUND.ROUND.</span>
          <span>.ROUND.ROUND.ROUND.ROUND</span>
          <span>ROUND.ROUND.ROUND.ROUND.</span>
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-white/[0.04]" />
          <div className="absolute right-8 -bottom-16 w-52 h-52 rounded-full bg-white/[0.03]" />
          <div className="absolute left-1/2 -top-8 w-16 h-64 rotate-[28deg] bg-white/[0.035]" />
          <div className="absolute left-[64%] -top-8 w-8 h-64 rotate-[28deg] bg-white/[0.035]" />
        </div>
      )}

      {/* Top row: Group Logo (if uploaded) or Signature "R." monogram */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={title}
            className="w-10 h-10 rounded-2xl object-cover bg-white/90 dark:bg-[#141416] ring-2 ring-white/40 shrink-0"
          />
        ) : (
          <span
            className={`text-2xl font-bold tracking-tight leading-none ${
              isLime ? 'text-[#202020]' : 'text-[#c9f158]'
            }`}
          >
            R.
          </span>
        )}

        {badgeText ? (
          <span
            className={`text-xs font-medium tracking-tight truncate max-w-[160px] ${
              isLime ? 'text-[#202020]/75' : 'text-white/70'
            }`}
          >
            {badgeText}
          </span>
        ) : (
          <div className="flex items-center" aria-hidden="true">
            <span
              className={`w-5 h-5 rounded-full ${
                isLime ? 'bg-[#202020]/85' : 'bg-[#c9f158]'
              }`}
            />
            <span
              className={`w-5 h-5 rounded-full -ml-2 ${
                isLime ? 'bg-white/75' : 'bg-white/30'
              }`}
            />
          </div>
        )}
      </div>

      {/* Bottom row: Title, meta & floating white "Détails" pill button */}
      <div className="relative z-10 flex items-end justify-between gap-2.5 sm:gap-3 mt-4 sm:mt-6">
        <div className="min-w-0">
          <p
            className={`text-xs font-medium truncate ${
              isLime ? 'text-[#202020]/65' : 'text-white/60'
            }`}
          >
            {subtitle}
          </p>
          <p className="text-[17px] font-bold tracking-tight leading-snug truncate mt-0.5">
            {title}
          </p>
          <p
            className={`text-xs font-semibold tabular-nums mt-1 ${
              isLime ? 'text-[#202020]/80' : 'text-[#c9f158]'
            }`}
          >
            {bottomMeta}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAction();
          }}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap ${
            isLime
              ? 'bg-white text-[#202020]'
              : 'bg-white/12 text-white hover:bg-white/20'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{actionLabel}</span>
        </button>
      </div>
    </div>
  );
};
