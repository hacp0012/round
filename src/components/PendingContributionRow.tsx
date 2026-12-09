import React from 'react';
import { ContributionSheet } from '../types/round';
import { daysRemaining, formatMoney, isExpiringSoon } from '../utils/format';
import { ActionButton } from './ActionButton';

interface PendingContributionRowProps {
  sheet: ContributionSheet;
  groupName?: string;
  onSelect?: (sheet: ContributionSheet) => void;
  onContribute: (sheet: ContributionSheet) => void;
}

export const PendingContributionRow: React.FC<PendingContributionRowProps> = ({
  sheet,
  groupName,
  onSelect,
  onContribute,
}) => {
  const soon = isExpiringSoon(sheet.expiresAt, 7);
  const dLeft = daysRemaining(sheet.expiresAt);

  return (
    <div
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
      className={`py-3 sm:py-4 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5 sm:gap-3 ${
        onSelect
          ? 'cursor-pointer rounded-xl -mx-2 px-2 hover:bg-[#f2f3f5]/70 dark:hover:bg-[#252529]/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40'
          : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 truncate">
          {groupName}
          {sheet.isMandatory ? ' · Obligatoire' : ' · Facultative'}
          {soon && dLeft !== null ? ` · Expire dans ${dLeft} j` : ''}
        </p>
        <p className="text-[15px] font-bold text-[#202020] dark:text-[#f5f5f7] truncate mt-0.5">
          {sheet.title}
        </p>
        {sheet.description && (
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-0.5 line-clamp-2">
            {sheet.description}
          </p>
        )}
        <p className="text-xs font-semibold tabular-nums text-[#202020]/70 dark:text-[#f5f5f7]/70 mt-0.5">
          {sheet.amountType === 'fixed' && sheet.fixedAmount
            ? formatMoney(sheet.fixedAmount, sheet.currency)
            : `Montant libre (${sheet.currency})`}
        </p>
      </div>

      <ActionButton
        variant={sheet.isMandatory ? 'primary' : 'secondary'}
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          onContribute(sheet);
        }}
      >
        Cotiser
      </ActionButton>
    </div>
  );
};
