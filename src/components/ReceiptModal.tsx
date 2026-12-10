import React from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { Contribution } from '../types/round';
import {
  formatMoney,
  formatShortDate,
  formatTime,
  getOperatorMeta,
} from '../utils/format';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';
import { StatusBadge } from './StatusBadge';

interface ReceiptModalProps {
  receipt: Contribution | null;
  sheetTitle: string;
  onClose: () => void;
  onVerifyPending: (txRef: string) => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  receipt,
  sheetTitle,
  onClose,
  onVerifyPending,
}) => {
  const lastRef = React.useRef<{ receipt: Contribution; title: string } | null>(
    null
  );
  if (receipt) {
    lastRef.current = { receipt, title: sheetTitle };
  }
  const current = receipt ? { receipt, title: sheetTitle } : lastRef.current;

  return (
    <BottomSheetModal
      open={Boolean(receipt)}
      onClose={onClose}
      title="Reçu de cotisation"
      maxWidthClass="sm:max-w-[420px]"
    >
      {current && (
        <div className="space-y-4">
          <div className="rounded-[22px] bg-[#f2f3f5] dark:bg-[#252529] p-4 sm:p-5 text-center">
            <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
              Total débité (frais inclus)
            </p>
            <p className="text-2xl sm:text-3xl font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] mt-1">
              {formatMoney(
                current.receipt.currency === 'USD'
                  ? Math.round(
                      (current.receipt.amount + current.receipt.feeAmount) * 100
                    ) / 100
                  : Math.round(
                      current.receipt.amount + current.receipt.feeAmount
                    ),
                current.receipt.currency
              )}
            </p>
            <p className="text-[11px] text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-1 tabular-nums">
              Crédité à la cagnotte :{' '}
              {formatMoney(current.receipt.amount, current.receipt.currency)}
            </p>
            <div className="mt-2.5 flex justify-center">
              <StatusBadge
                size="sm"
                label={
                  current.receipt.paymentStatus === 'completed'
                    ? 'Paiement confirmé'
                    : current.receipt.paymentStatus === 'pending'
                      ? 'En attente de confirmation'
                      : 'Paiement échoué'
                }
                tone={
                  current.receipt.paymentStatus === 'completed'
                    ? 'lime'
                    : current.receipt.paymentStatus === 'pending'
                      ? 'neutral'
                      : 'danger'
                }
              />
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Fiche
              </span>
              <span className="font-semibold text-right text-[#202020] dark:text-[#f5f5f7]">
                {current.title}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Opérateur
              </span>
              <span className="font-semibold text-[#202020] dark:text-[#f5f5f7]">
                {getOperatorMeta(current.receipt.operator).label}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Téléphone
              </span>
              <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                {current.receipt.phone}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Montant cotisation (100 %)
              </span>
              <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                {formatMoney(current.receipt.amount, current.receipt.currency)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Frais passerelle (en sus)
              </span>
              <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                +{' '}
                {formatMoney(
                  current.receipt.feeAmount,
                  current.receipt.currency
                )}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Référence
              </span>
              <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                {current.receipt.txRef}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Date
              </span>
              <span className="font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#202020]/45 dark:text-[#f5f5f7]/45" />
                {formatShortDate(current.receipt.paidAt)} à{' '}
                {formatTime(current.receipt.paidAt)}
              </span>
            </div>
          </div>

          {current.receipt.paymentStatus === 'pending' && (
            <ActionButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => onVerifyPending(current.receipt.txRef)}
            >
              <RefreshCw className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
              <span>Vérifier mon paiement</span>
            </ActionButton>
          )}
        </div>
      )}
    </BottomSheetModal>
  );
};
