import React from 'react';
import { Contribution } from '../types/round';
import { formatMoney, formatTime } from '../utils/format';

interface PublicActivityRowProps {
  contribution: Contribution;
  sheetTitle?: string;
}

export const PublicActivityRow: React.FC<PublicActivityRowProps> = ({
  contribution,
  sheetTitle,
}) => {
  return (
    <div className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] flex items-center justify-center text-xs font-bold text-[#202020] dark:text-[#f5f5f7] shrink-0">
          {contribution.isAnonymous
            ? 'A'
            : contribution.contributorName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
            {contribution.isAnonymous
              ? 'Contributeur anonyme'
              : contribution.contributorName}
          </p>
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 truncate">
            {sheetTitle} · {formatTime(contribution.paidAt)}
          </p>
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold tabular-nums text-[#202020] dark:text-[#c9f158]">
          +{formatMoney(contribution.amount, contribution.currency)}
        </p>
      </div>
    </div>
  );
};
