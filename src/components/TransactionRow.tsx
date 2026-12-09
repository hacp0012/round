import React from 'react';
import { Contribution } from '../types/round';
import {
  formatDayHeader,
  formatMoney,
  formatShortDate,
  formatTime,
  getOperatorMeta,
} from '../utils/format';
import { StatusBadge } from './StatusBadge';

interface TransactionRowProps {
  contribution: Contribution;
  sheetTitle: string;
  hideAmount?: boolean;
  showFullDate?: boolean;
  onSelect: (contribution: Contribution) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  contribution,
  sheetTitle,
  hideAmount = false,
  showFullDate = false,
  onSelect,
}) => {
  const op = getOperatorMeta(contribution.operator);
  const badgeTone =
    contribution.paymentStatus === 'completed'
      ? 'lime'
      : contribution.paymentStatus === 'pending'
        ? 'neutral'
        : 'danger';
  const badgeLabel =
    contribution.paymentStatus === 'completed'
      ? showFullDate
        ? 'Reçu OK'
        : 'Confirmé'
      : contribution.paymentStatus === 'pending'
        ? 'En attente'
        : 'Échoué';

  return (
    <button
      type="button"
      onClick={() => onSelect(contribution)}
      className="w-full py-2.5 sm:py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5 sm:gap-3 text-left"
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <span
          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center text-xs font-bold shrink-0 ${op.accentBg} ${op.accentText}`}
        >
          {op.shortLabel.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
            {sheetTitle}
          </p>
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 truncate">
            {showFullDate
              ? `${formatShortDate(contribution.paidAt)}, ${formatTime(contribution.paidAt)}`
              : `${formatTime(contribution.paidAt)} · ${op.shortLabel}`}
          </p>
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
          {hideAmount
            ? '••••'
            : `-${formatMoney(contribution.amount, contribution.currency)}`}
        </p>
        <div className="mt-0.5 sm:mt-1 flex justify-end">
          <StatusBadge label={badgeLabel} tone={badgeTone} />
        </div>
      </div>
    </button>
  );
};

interface TransactionDayGroupProps {
  items: Contribution[];
  getSheetTitle: (sheetId: string) => string;
  onSelect: (contribution: Contribution) => void;
}

export const TransactionDayGroup: React.FC<TransactionDayGroupProps> = ({
  items,
  getSheetTitle,
  onSelect,
}) => {
  const usdSum = items
    .filter((i) => i.currency === 'USD' && i.paymentStatus === 'completed')
    .reduce((a, b) => a + b.amount, 0);
  const cdfSum = items
    .filter((i) => i.currency === 'CDF' && i.paymentStatus === 'completed')
    .reduce((a, b) => a + b.amount, 0);

  return (
    <div className="bg-white dark:bg-[#1c1c1f] rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5">
      <div className="flex items-start justify-between pb-2.5 sm:pb-3 mb-1 border-b border-[#f2f3f5] dark:border-white/[0.06]">
        <div>
          <p className="text-[11px] font-medium text-[#202020]/45 dark:text-[#f5f5f7]/45">
            Date
          </p>
          <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            {formatDayHeader(items[0].paidAt)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium text-[#202020]/45 dark:text-[#f5f5f7]/45">
            Total
          </p>
          <p className="text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            {usdSum > 0 && `-${formatMoney(usdSum, 'USD')}`}
            {usdSum > 0 && cdfSum > 0 && ' · '}
            {cdfSum > 0 && `-${formatMoney(cdfSum, 'CDF')}`}
            {usdSum === 0 && cdfSum === 0 && '—'}
          </p>
        </div>
      </div>

      <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
        {items.map((c) => (
          <TransactionRow
            key={c.id}
            contribution={c}
            sheetTitle={getSheetTitle(c.sheetId)}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
};
