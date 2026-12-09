import React from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { LedgerEntry } from '../types/round';
import { formatMoney, formatShortDate, formatTime } from '../utils/format';

interface LedgerEntryRowProps {
  entry: LedgerEntry;
  sheetTitle?: string;
  showFees?: boolean;
}

export const LedgerEntryRow: React.FC<LedgerEntryRowProps> = ({
  entry,
  sheetTitle,
  showFees = false,
}) => {
  const isCredit = entry.direction === 'credit';
  return (
    <div className="py-2.5 sm:py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5 sm:gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
            isCredit
              ? 'bg-[#c9f158] text-[#202020]'
              : 'bg-[#202020] dark:bg-[#2f2f35] text-white'
          }`}
        >
          {isCredit ? (
            <ArrowDownLeft className="w-4 h-4" />
          ) : (
            <ArrowUpRight className="w-4 h-4" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
            {entry.note}
          </p>
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 truncate">
            {sheetTitle ? `${sheetTitle} · ` : ''}
            {formatShortDate(entry.createdAt)} à {formatTime(entry.createdAt)}
          </p>
        </div>
      </div>

      <div className="text-right shrink-0 tabular-nums">
        <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
          {isCredit ? '+' : '-'}
          {formatMoney(entry.netAmount, entry.currency)}
        </p>
        <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/50">
          {showFees
            ? `Frais ${formatMoney(entry.feeAmount, entry.currency)} · `
            : ''}
          Solde {formatMoney(entry.balanceAfter, entry.currency)}
        </p>
      </div>
    </div>
  );
};
