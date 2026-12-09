import React from 'react';
import { Clock, Layers, Users } from 'lucide-react';
import { ContributionSheet, User } from '../types/round';
import { daysRemaining, formatMoney, formatShortDate } from '../utils/format';
import { Avatar } from './Avatar';
import { ActionButton } from './ActionButton';
import { ProgressBar } from './ProgressBar';
import { SurfaceCard } from './SurfaceCard';

interface PublicSheetCardProps {
  sheet: ContributionSheet;
  groupName?: string;
  collected: number;
  contribCount: number;
  creator?: User;
  onSelect?: (sheet: ContributionSheet) => void;
  onContribute: (sheet: ContributionSheet) => void;
}

export const PublicSheetCard: React.FC<PublicSheetCardProps> = ({
  sheet,
  groupName,
  collected,
  contribCount,
  creator,
  onSelect,
  onContribute,
}) => {
  const target = sheet.targetAmount ?? 0;
  const progress =
    target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const daysLeft = daysRemaining(sheet.expiresAt);
  const carryingGroup = groupName || sheet.groupName;

  return (
    <SurfaceCard
      tone="white"
      padding="md"
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect ? () => onSelect(sheet) : undefined}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(sheet);
              }
            }
          : undefined
      }
      className={`flex flex-col justify-between gap-3.5 sm:gap-5 ${
        onSelect
          ? 'cursor-pointer transition-all hover:ring-1 hover:ring-[#202020]/10 dark:hover:ring-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40'
          : ''
      }`}
    >
      <div>
        {sheet.imageUrl && (
          <div className="mb-3.5 rounded-[18px] overflow-hidden bg-[#f2f3f5] dark:bg-[#252529] aspect-[16/9]">
            <img
              src={sheet.imageUrl}
              alt={sheet.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="flex items-center justify-between gap-3 text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
            {carryingGroup && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#202020] dark:text-[#c9f158] truncate">
                <Layers className="w-3 h-3 shrink-0" />
                <span className="truncate">{carryingGroup}</span>
              </span>
            )}
            <span>
              {carryingGroup ? ' · ' : ''}
              {sheet.currency}
              {daysLeft !== null && ` · ${daysLeft} j restants`}
            </span>
          </span>
          <span className="tabular-nums font-semibold text-[#202020] dark:text-[#f5f5f7] shrink-0">
            {progress} %
          </span>
        </div>

        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-1.5 sm:mt-2 leading-snug">
          {sheet.title}
        </h2>
        <p className="text-sm text-[#202020]/60 dark:text-[#f5f5f7]/65 mt-1.5 sm:mt-2 leading-relaxed line-clamp-2">
          {sheet.description}
        </p>

        <div className="mt-3.5 sm:mt-5">
          <div className="flex items-baseline justify-between gap-2 mb-1.5 sm:mb-2">
            <span className="text-lg sm:text-xl font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
              {formatMoney(collected, sheet.currency)}
            </span>
            {target > 0 && (
              <span className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/50 tabular-nums">
                Objectif {formatMoney(target, sheet.currency)}
              </span>
            )}
          </div>
          <ProgressBar percent={progress} />
        </div>
      </div>

      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
          <div className="flex items-center gap-2 min-w-0">
            {creator && (
              <Avatar name={creator.name} src={creator.avatarUrl} size="xs" />
            )}
            <span className="truncate">
              {carryingGroup
                ? `Groupe ${carryingGroup}`
                : `Par ${creator?.name ?? 'Admin de groupe'}`}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {contribCount}
            </span>
            {sheet.expiresAt && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {formatShortDate(sheet.expiresAt)}
              </span>
            )}
          </div>
        </div>

        <ActionButton
          variant="primary"
          size="lg"
          fullWidth
          onClick={(e) => {
            e.stopPropagation();
            onContribute(sheet);
          }}
        >
          Contribuer maintenant
        </ActionButton>
      </div>
    </SurfaceCard>
  );
};
