import React from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { ContributionSheet, SheetWallet } from '../types/round';
import { formatMoney, isExpired } from '../utils/format';
import { ActionButton } from './ActionButton';
import { BadgeTone, StatusBadge } from './StatusBadge';
import { SurfaceCard } from './SurfaceCard';

const SHEET_STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  pending_approval: { label: 'En attente Admin', tone: 'warning' },
  active: { label: 'Active', tone: 'lime' },
  rejected: { label: 'Rejetée', tone: 'danger' },
  expired: { label: 'Expirée', tone: 'neutral' },
  closed: { label: 'Clôturée', tone: 'neutral' },
};

interface ManagerSheetCardProps {
  sheet: ContributionSheet;
  wallet?: SheetWallet;
  groupName?: string;
  onSelect?: (sheet: ContributionSheet) => void;
  onTrackPayments: (sheet: ContributionSheet) => void;
  onEdit: (sheet: ContributionSheet) => void;
  onPublish: (sheet: ContributionSheet) => void;
  onClose: (sheet: ContributionSheet) => void;
  onDelete?: (sheet: ContributionSheet) => void;
}

export const ManagerSheetCard: React.FC<ManagerSheetCardProps> = ({
  sheet,
  wallet,
  groupName,
  onSelect,
  onTrackPayments,
  onEdit,
  onPublish,
  onClose,
  onDelete,
}) => {
  const effectiveStatus =
    sheet.status === 'active' && isExpired(sheet.expiresAt)
      ? 'expired'
      : sheet.status;
  const st = SHEET_STATUS_MAP[effectiveStatus] ?? SHEET_STATUS_MAP.draft;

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
      className={`flex flex-col justify-between gap-3 sm:gap-4 ${
        onSelect
          ? 'cursor-pointer transition-all hover:ring-1 hover:ring-[#202020]/10 dark:hover:ring-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40'
          : ''
      }`}
    >
      <div>
        {sheet.imageUrl && (
          <div className="mb-3 rounded-[16px] overflow-hidden bg-[#f2f3f5] dark:bg-[#252529] aspect-[16/9]">
            <img
              src={sheet.imageUrl}
              alt={sheet.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 truncate">
            {sheet.visibility === 'public'
              ? `Publique · ${groupName ?? sheet.groupName ?? 'Groupe'}`
              : `Privée · ${groupName ?? sheet.groupName ?? 'Groupe'}`}
            {sheet.isMandatory ? ' · Obligatoire' : ''}
          </span>
          <StatusBadge label={st.label} tone={st.tone} size="sm" />
        </div>

        <h3 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#f5f5f7] mt-1.5 sm:mt-2 leading-snug">
          {sheet.title}
        </h3>
        <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/65 mt-1 sm:mt-1.5 leading-relaxed line-clamp-2">
          {sheet.description}
        </p>

        {sheet.status === 'rejected' && sheet.rejectionReason && (
          <div className="mt-2.5 sm:mt-3 rounded-[16px] bg-[#fef2f2] dark:bg-red-500/15 px-3 sm:px-3.5 py-2 sm:py-2.5 text-xs text-[#991b1b] dark:text-red-300">
            <p className="font-bold">Motif du rejet Admin :</p>
            <p className="mt-0.5">{sheet.rejectionReason}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mt-3 sm:mt-4 rounded-[18px] sm:rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] p-3 sm:p-3.5">
          <div>
            <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Collecté brut
            </p>
            <p className="text-base font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
              {formatMoney(wallet?.grossCollected ?? 0, sheet.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Solde net dispo
            </p>
            <p className="text-base font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
              {formatMoney(wallet?.netBalance ?? 0, sheet.currency)}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          variant="primary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onTrackPayments(sheet);
          }}
        >
          {sheet.visibility === 'public' ? 'Suivi soutiens' : 'Suivi paiements'}
        </ActionButton>
        <ActionButton
          variant="secondary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(sheet);
          }}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Modifier</span>
        </ActionButton>
        {(sheet.status === 'draft' || sheet.status === 'rejected') && (
          <ActionButton
            variant="lime"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onPublish(sheet);
            }}
          >
            {sheet.visibility === 'public' ? 'Soumettre' : 'Publier'}
          </ActionButton>
        )}
        {sheet.status === 'active' && (
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onClose(sheet);
            }}
          >
            Clôturer
          </ActionButton>
        )}
        {onDelete &&
          sheet.status !== 'active' &&
          (wallet?.grossCollected ?? 0) === 0 && (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(sheet);
              }}
              className="text-[#dc2626] dark:text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer</span>
            </ActionButton>
          )}
      </div>
    </SurfaceCard>
  );
};
