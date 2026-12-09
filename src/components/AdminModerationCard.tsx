import React, { useEffect, useState } from 'react';
import { Check, Layers, Play } from 'lucide-react';
import {
  ContributionSheet,
  SheetWallet,
  WithdrawalRequest,
} from '../types/round';
import { formatMoney, formatShortDate, getOperatorMeta } from '../utils/format';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';
import { StatusBadge } from './StatusBadge';
import { SurfaceCard } from './SurfaceCard';

interface PendingSheetModerationCardProps {
  sheet: ContributionSheet;
  groupName?: string;
  creatorName: string;
  busy?: boolean;
  onSelect?: (sheet: ContributionSheet) => void;
  onApprove: () => void;
  onReject: () => void;
}

export const PendingSheetModerationCard: React.FC<
  PendingSheetModerationCardProps
> = ({
  sheet,
  groupName,
  creatorName,
  busy = false,
  onSelect,
  onApprove,
  onReject,
}) => {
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
      className={`space-y-3 sm:space-y-4 ${
        onSelect
          ? 'cursor-pointer transition-all hover:ring-1 hover:ring-[#202020]/10 dark:hover:ring-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40'
          : ''
      }`}
    >
      {sheet.imageUrl && (
        <div className="rounded-[16px] overflow-hidden bg-[#f2f3f5] dark:bg-[#252529] aspect-[16/9]">
          <img
            src={sheet.imageUrl}
            alt={sheet.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {carryingGroup && (
            <StatusBadge
              label={carryingGroup}
              tone="lime"
              size="sm"
              icon={<Layers className="w-3 h-3" />}
            />
          )}
          <span>
            Par{' '}
            <strong className="text-[#202020] dark:text-[#f5f5f7]">
              {creatorName}
            </strong>
          </span>
        </div>
        <span className="tabular-nums font-semibold text-[#202020] dark:text-[#f5f5f7]">
          {sheet.targetAmount
            ? `Objectif ${formatMoney(sheet.targetAmount, sheet.currency)}`
            : sheet.currency}
        </span>
      </div>

      <div>
        <h3 className="text-lg font-bold text-[#202020] dark:text-[#f5f5f7]">
          {sheet.title}
        </h3>
        <p className="text-sm text-[#202020]/65 dark:text-[#f5f5f7]/65 mt-1.5 leading-relaxed line-clamp-2">
          {sheet.description}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <ActionButton
          variant="lime"
          size="md"
          loading={busy}
          onClick={(e) => {
            e.stopPropagation();
            onApprove();
          }}
        >
          <Check className="w-4 h-4" />
          <span>Approuver (Publier)</span>
        </ActionButton>
        <ActionButton
          variant="secondary"
          size="md"
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation();
            onReject();
          }}
          className="text-[#dc2626] dark:text-red-400"
        >
          Rejeter (avec motif)
        </ActionButton>
      </div>
    </SurfaceCard>
  );
};

interface PendingWithdrawalCardProps {
  withdrawal: WithdrawalRequest;
  groupName?: string;
  sheetTitle?: string;
  requesterName?: string;
  wallet?: SheetWallet;
  busy?: boolean;
  onStartProcessing?: () => void;
  onComplete?: () => void;
  onReject: () => void;
}

export const PendingWithdrawalCard: React.FC<PendingWithdrawalCardProps> = ({
  withdrawal,
  groupName,
  sheetTitle,
  requesterName,
  wallet,
  busy = false,
  onStartProcessing,
  onComplete,
  onReject,
}) => {
  const isProcessing = withdrawal.status === 'processing';
  return (
    <SurfaceCard tone="white" padding="md" className="space-y-3 sm:space-y-4">
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge
              label={isProcessing ? 'En traitement' : 'Demandée'}
              tone={isProcessing ? 'dark' : 'warning'}
              size="sm"
            />
            {groupName && (
              <span className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 truncate">
                {groupName}
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] truncate mt-1">
            {sheetTitle || `Solde du groupe ${groupName ?? ''}`}
          </h3>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-0.5">
            Demandé par {requesterName ?? 'Admin du groupe'} ·{' '}
            {formatShortDate(withdrawal.createdAt)}
          </p>
        </div>
        <p className="text-lg sm:text-xl font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] shrink-0">
          {formatMoney(withdrawal.amount, withdrawal.currency)}
        </p>
      </div>

      <div className="rounded-[16px] sm:rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3 sm:p-3.5 text-xs space-y-1.5">
        <div className="flex justify-between gap-2">
          <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
            Destination
          </span>
          <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
            {getOperatorMeta(withdrawal.operator).label} ·{' '}
            {withdrawal.destinationPhone}
          </span>
        </div>
        {wallet && (
          <div className="flex justify-between gap-2">
            <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
              Solde net de la fiche
            </span>
            <span className="font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
              {formatMoney(wallet.netBalance, withdrawal.currency)}
            </span>
          </div>
        )}
        {isProcessing && withdrawal.processedAt && (
          <div className="flex justify-between gap-2">
            <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
              Prise en charge
            </span>
            <span className="font-semibold text-[#202020] dark:text-[#c9f158]">
              Annulation verrouillée ({formatShortDate(withdrawal.processedAt)})
            </span>
          </div>
        )}
        {withdrawal.payoutTxRef && (
          <div className="flex justify-between gap-2">
            <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
              Réf. B2C MaishaPay
            </span>
            <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
              {withdrawal.payoutTxRef}
            </span>
          </div>
        )}
      </div>

      {withdrawal.payoutError && (
        <div className="rounded-[14px] bg-[#fef2f2] dark:bg-red-500/15 px-3 py-2 text-xs text-[#991b1b] dark:text-red-300">
          <p className="font-bold">Dernier échec B2C MaishaPay :</p>
          <p className="mt-0.5">{withdrawal.payoutError}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {!isProcessing && onStartProcessing ? (
          <ActionButton
            variant="primary"
            size="md"
            loading={busy}
            onClick={onStartProcessing}
          >
            <Play className="w-3.5 h-3.5 text-[#c9f158] dark:text-[#141416]" />
            <span>Démarrer traitement</span>
          </ActionButton>
        ) : isProcessing && onComplete ? (
          <ActionButton
            variant="lime"
            size="md"
            loading={busy}
            onClick={onComplete}
          >
            <Check className="w-4 h-4" />
            <span>Exécuter B2C MaishaPay</span>
          </ActionButton>
        ) : null}

        <ActionButton
          variant="secondary"
          size="md"
          disabled={busy}
          onClick={onReject}
          className="text-[#dc2626] dark:text-red-400"
        >
          Rejeter
        </ActionButton>
      </div>
    </SurfaceCard>
  );
};

interface RejectReasonModalProps {
  open: boolean;
  targetTitle: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export const RejectReasonModal: React.FC<RejectReasonModalProps> = ({
  open,
  targetTitle,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const lastTitleRef = React.useRef(targetTitle);
  if (open && targetTitle) lastTitleRef.current = targetTitle;
  const displayTitle = open ? targetTitle : lastTitleRef.current;

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="Motif de rejet obligatoire"
      maxWidthClass="sm:max-w-[440px]"
    >
      <div className="space-y-4">
        <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
          Cible :{' '}
          <strong className="text-[#202020] dark:text-[#f5f5f7]">
            {displayTitle}
          </strong>
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(reason);
          }}
          className="space-y-4"
        >
          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Expliquez clairement la raison du refus à l’administrateur du groupe..."
              className="w-full bg-transparent text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none resize-none"
            />
          </div>
          <ActionButton type="submit" variant="danger" size="lg" fullWidth>
            Confirmer le rejet
          </ActionButton>
        </form>
      </div>
    </BottomSheetModal>
  );
};
