import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';

export interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  onConfirm: () => Promise<void> | void;
}

interface ConfirmModalProps {
  dialog: ConfirmDialogState | null;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  dialog,
  onClose,
}) => {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (!dialog || busy) return;
    setBusy(true);
    try {
      await dialog.onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const isDanger = (dialog?.tone ?? 'danger') === 'danger';

  return (
    <BottomSheetModal
      open={Boolean(dialog)}
      onClose={() => {
        if (!busy) onClose();
      }}
      title={dialog?.title ?? 'Confirmer l’action'}
      maxWidthClass="sm:max-w-[420px]"
    >
      {dialog && (
        <div className="space-y-4">
          <div
            className={`rounded-[18px] p-3.5 flex items-start gap-3 ${
              isDanger
                ? 'bg-[#fef2f2] dark:bg-red-500/15 text-[#991b1b] dark:text-red-300'
                : 'bg-[#fff7ed] dark:bg-amber-500/15 text-[#9a3412] dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm leading-relaxed">
              {dialog.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <ActionButton
              variant="secondary"
              size="md"
              disabled={busy}
              onClick={onClose}
            >
              {dialog.cancelLabel ?? 'Annuler'}
            </ActionButton>
            <ActionButton
              variant={isDanger ? 'danger' : 'primary'}
              size="md"
              loading={busy}
              onClick={() => void handleConfirm()}
            >
              {dialog.confirmLabel ?? 'Confirmer'}
            </ActionButton>
          </div>
        </div>
      )}
    </BottomSheetModal>
  );
};
