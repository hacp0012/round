import React from 'react';
import { Lock, X } from 'lucide-react';
import {
  ContributionSheet,
  SheetWallet,
  WithdrawalRequest,
} from '../types/round';
import { formatMoney, formatShortDate, getOperatorMeta } from '../utils/format';
import { ActionButton } from './ActionButton';
import { StatusBadge } from './StatusBadge';

interface WalletSummaryRowProps {
  sheet: ContributionSheet;
  wallet: SheetWallet;
  availableBalance: number;
  onRequestWithdraw: (sheet: ContributionSheet, available: number) => void;
}

export const WalletSummaryRow: React.FC<WalletSummaryRowProps> = ({
  sheet,
  wallet,
  availableBalance,
  onRequestWithdraw,
}) => {
  return (
    <div className="py-3 sm:py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
          {sheet.title}
        </p>
        <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 tabular-nums mt-0.5">
          Brut {formatMoney(wallet.grossCollected, wallet.currency)} · Frais{' '}
          {formatMoney(wallet.feesTotal, wallet.currency)} · Décaissé{' '}
          {formatMoney(wallet.totalWithdrawn, wallet.currency)}
        </p>
      </div>
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
        <div className="text-left sm:text-right">
          <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/50">
            Disponible
          </p>
          <p className="text-base font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
            {formatMoney(availableBalance, wallet.currency)}
          </p>
        </div>
        <ActionButton
          variant="primary"
          size="sm"
          disabled={availableBalance <= 0}
          onClick={() => onRequestWithdraw(sheet, availableBalance)}
        >
          Retirer
        </ActionButton>
      </div>
    </div>
  );
};

interface WithdrawalRequestRowProps {
  withdrawal: WithdrawalRequest;
  groupName?: string;
  sheetTitle?: string;
  canCancel?: boolean;
  cancelling?: boolean;
  onCancel?: (withdrawal: WithdrawalRequest) => void;
}

const WITHDRAWAL_BADGE_MAP: Record<
  WithdrawalRequest['status'],
  { label: string; tone: 'lime' | 'warning' | 'dark' | 'danger' | 'neutral' }
> = {
  pending: { label: 'Demandée', tone: 'warning' },
  processing: { label: 'En traitement', tone: 'dark' },
  completed: { label: 'Décaissée', tone: 'lime' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
  rejected: { label: 'Rejetée', tone: 'danger' },
};

export const WithdrawalRequestRow: React.FC<WithdrawalRequestRowProps> = ({
  withdrawal,
  groupName,
  sheetTitle,
  canCancel = false,
  cancelling = false,
  onCancel,
}) => {
  const badge = WITHDRAWAL_BADGE_MAP[withdrawal.status];

  return (
    <div className="py-3 sm:py-3.5 first:pt-1 last:pb-1 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
            {sheetTitle || groupName || 'Décaissement groupe'}
          </p>
          {groupName && sheetTitle && (
            <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/50 truncate">
              {groupName} · {formatShortDate(withdrawal.createdAt)}
            </p>
          )}
        </div>
        <p className="text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] shrink-0">
          {formatMoney(withdrawal.amount, withdrawal.currency)}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
        <span className="tabular-nums">
          {getOperatorMeta(withdrawal.operator).shortLabel} ·{' '}
          {withdrawal.destinationPhone}
        </span>

        <div className="flex items-center gap-2">
          <StatusBadge label={badge.label} tone={badge.tone} size="sm" />

          {canCancel && withdrawal.status === 'pending' && onCancel && (
            <ActionButton
              variant="dangerSoft"
              size="sm"
              loading={cancelling}
              onClick={() => onCancel(withdrawal)}
            >
              <X className="w-3.5 h-3.5" />
              <span>Annuler</span>
            </ActionButton>
          )}

          {canCancel && withdrawal.status === 'processing' && (
            <span
              title="Le Super Administrateur a démarré le traitement : annulation verrouillée"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#202020]/50 dark:text-[#f5f5f7]/50"
            >
              <Lock className="w-3 h-3" />
              <span>Verrouillée</span>
            </span>
          )}
        </div>
      </div>

      {withdrawal.payoutTxRef && withdrawal.status === 'completed' && (
        <p className="text-[11px] font-medium text-[#202020]/55 dark:text-[#f5f5f7]/55 tabular-nums">
          Réf. B2C MaishaPay : {withdrawal.payoutTxRef}
          {withdrawal.providerRef &&
          withdrawal.providerRef !== withdrawal.payoutTxRef
            ? ` · Opérateur : ${withdrawal.providerRef}`
            : ''}
        </p>
      )}

      {withdrawal.rejectionReason && (
        <p className="text-xs text-[#dc2626] dark:text-red-400">
          Motif : {withdrawal.rejectionReason}
        </p>
      )}
    </div>
  );
};
