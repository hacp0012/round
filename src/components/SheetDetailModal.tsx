import React from 'react';
import {
  Calendar,
  Check,
  Clock,
  Layers,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { ContributionSheet, SheetWallet, User } from '../types/round';
import {
  daysRemaining,
  formatMoney,
  formatShortDate,
  isExpired,
} from '../utils/format';
import { ActionButton } from './ActionButton';
import { Avatar } from './Avatar';
import { BottomSheetModal } from './BottomSheetModal';
import { ProgressBar } from './ProgressBar';
import { BadgeTone, StatusBadge } from './StatusBadge';

const SHEET_STATUS_LABELS: Record<string, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  pending_approval: { label: 'En attente Admin', tone: 'warning' },
  active: { label: 'Active', tone: 'lime' },
  rejected: { label: 'Rejetée', tone: 'danger' },
  expired: { label: 'Expirée', tone: 'neutral' },
  closed: { label: 'Clôturée', tone: 'neutral' },
};

export interface SheetDetailModalProps {
  sheet: ContributionSheet | null;
  groupName?: string;
  creator?: User;
  creatorName?: string;
  wallet?: SheetWallet;
  collected?: number;
  contribCount?: number;
  memberPaidAmount?: number;
  isPaidFull?: boolean;
  showWalletBreakdown?: boolean;
  onClose: () => void;
  onContribute?: (sheet: ContributionSheet) => void;
  footerActions?: React.ReactNode;
}

export const SheetDetailModal: React.FC<SheetDetailModalProps> = ({
  sheet,
  groupName,
  creator,
  creatorName,
  wallet,
  collected,
  contribCount,
  memberPaidAmount,
  isPaidFull = false,
  showWalletBreakdown = false,
  onClose,
  onContribute,
  footerActions,
}) => {
  const lastRef = React.useRef<{
    sheet: ContributionSheet;
    groupName?: string;
    creator?: User;
    creatorName?: string;
    wallet?: SheetWallet;
    collected?: number;
    contribCount?: number;
    memberPaidAmount?: number;
    isPaidFull: boolean;
    showWalletBreakdown: boolean;
  } | null>(null);

  if (sheet) {
    lastRef.current = {
      sheet,
      groupName,
      creator,
      creatorName,
      wallet,
      collected,
      contribCount,
      memberPaidAmount,
      isPaidFull,
      showWalletBreakdown,
    };
  }

  const current = sheet
    ? {
        sheet,
        groupName,
        creator,
        creatorName,
        wallet,
        collected,
        contribCount,
        memberPaidAmount,
        isPaidFull,
        showWalletBreakdown,
      }
    : lastRef.current;

  const activeSheet = current?.sheet;
  const carryingGroup = current?.groupName || activeSheet?.groupName;
  const expired = activeSheet ? isExpired(activeSheet.expiresAt) : false;
  const dLeft = activeSheet ? daysRemaining(activeSheet.expiresAt) : null;
  const effectiveStatus = activeSheet
    ? activeSheet.status === 'active' && expired
      ? 'expired'
      : activeSheet.status
    : 'active';
  const statusMeta =
    SHEET_STATUS_LABELS[effectiveStatus] ?? SHEET_STATUS_LABELS.active;

  const grossCollected =
    current?.collected ?? current?.wallet?.grossCollected ?? 0;
  const target = activeSheet?.targetAmount ?? 0;
  const progress =
    target > 0 ? Math.min(100, Math.round((grossCollected / target) * 100)) : 0;

  const resolvedCreatorName =
    current?.creator?.name ?? current?.creatorName ?? 'Administrateur de groupe';

  const subtitleText = activeSheet
    ? [
        carryingGroup ? `Groupe ${carryingGroup}` : null,
        activeSheet.visibility === 'public'
          ? 'Cagnotte publique'
          : 'Fiche privée',
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  const canContribute =
    Boolean(onContribute) &&
    Boolean(activeSheet) &&
    activeSheet?.status === 'active' &&
    !expired &&
    !current?.isPaidFull;

  return (
    <BottomSheetModal
      open={Boolean(sheet)}
      onClose={onClose}
      title={activeSheet?.title ?? 'Détails de la fiche'}
      subtitle={subtitleText}
      maxWidthClass="sm:max-w-[540px]"
    >
      {activeSheet && current && (
        <div className="space-y-4">
          {activeSheet.imageUrl && (
            <div className="rounded-[20px] overflow-hidden bg-[#f2f3f5] dark:bg-[#252529]">
              <img
                src={activeSheet.imageUrl}
                alt={activeSheet.title}
                className="w-full max-h-72 sm:max-h-80 object-cover"
              />
            </div>
          )}

          {/* Badges de statut et caractéristiques */}
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge
              label={statusMeta.label}
              tone={statusMeta.tone}
              size="sm"
            />
            <StatusBadge
              label={
                activeSheet.visibility === 'public' ? 'Publique' : 'Privée'
              }
              tone={activeSheet.visibility === 'public' ? 'lime' : 'neutral'}
              size="sm"
            />
            {activeSheet.visibility === 'private' && (
              <StatusBadge
                label={activeSheet.isMandatory ? 'Obligatoire' : 'Facultative'}
                tone={activeSheet.isMandatory ? 'warning' : 'neutral'}
                size="sm"
              />
            )}
            {dLeft !== null && !expired && activeSheet.status === 'active' && (
              <StatusBadge
                label={`${dLeft} j restant${dLeft > 1 ? 's' : ''}`}
                tone="neutral"
                size="sm"
                icon={<Clock className="w-3 h-3" />}
              />
            )}
          </div>

          {/* Description complète */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#202020]/45 dark:text-[#f5f5f7]/45">
              Description
            </p>
            <p className="text-sm text-[#202020]/80 dark:text-[#f5f5f7]/80 leading-relaxed whitespace-pre-line">
              {activeSheet.description?.trim()
                ? activeSheet.description
                : 'Aucune description détaillée renseignée pour cette fiche.'}
            </p>
          </div>

          {/* Motif de rejet éventuel */}
          {activeSheet.status === 'rejected' && activeSheet.rejectionReason && (
            <div className="rounded-[18px] bg-[#fef2f2] dark:bg-red-500/15 px-4 py-3 text-xs text-[#991b1b] dark:text-red-300 space-y-1">
              <p className="font-bold">Motif du rejet Super Admin :</p>
              <p className="leading-relaxed whitespace-pre-line">
                {activeSheet.rejectionReason}
              </p>
            </div>
          )}

          {/* Progression / Collecte financière */}
          {(target > 0 ||
            grossCollected > 0 ||
            current.showWalletBreakdown ||
            (current.memberPaidAmount ?? 0) > 0) && (
            <div className="rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] p-4 space-y-3">
              {(target > 0 || grossCollected > 0 || current.showWalletBreakdown) && (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
                        Collecté brut
                      </p>
                      <p className="text-xl font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                        {formatMoney(grossCollected, activeSheet.currency)}
                      </p>
                    </div>
                    {target > 0 && (
                      <div className="text-right">
                        <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
                          Objectif ({progress} %)
                        </p>
                        <p className="text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                          {formatMoney(target, activeSheet.currency)}
                        </p>
                      </div>
                    )}
                  </div>
                  {target > 0 && (
                    <div className="mt-2">
                      <ProgressBar percent={progress} />
                    </div>
                  )}
                </div>
              )}

              {current.showWalletBreakdown && current.wallet && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#202020]/[0.06] dark:border-white/[0.06]">
                  <div>
                    <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
                      Solde net
                    </p>
                    <p className="text-xs sm:text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                      {formatMoney(current.wallet.netBalance, activeSheet.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
                      Frais
                    </p>
                    <p className="text-xs sm:text-sm font-semibold tabular-nums text-[#202020]/75 dark:text-[#f5f5f7]/75">
                      {formatMoney(current.wallet.feesTotal, activeSheet.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
                      Retiré
                    </p>
                    <p className="text-xs sm:text-sm font-semibold tabular-nums text-[#202020]/75 dark:text-[#f5f5f7]/75">
                      {formatMoney(
                        current.wallet.totalWithdrawn,
                        activeSheet.currency
                      )}
                    </p>
                  </div>
                </div>
              )}

              {(current.memberPaidAmount ?? 0) > 0 && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#202020]/[0.06] dark:border-white/[0.06] text-xs">
                  <span className="text-[#202020]/60 dark:text-[#f5f5f7]/60">
                    Déjà cotisé par vous
                  </span>
                  <span className="font-bold tabular-nums text-[#202020] dark:text-[#c9f158]">
                    {formatMoney(
                      current.memberPaidAmount ?? 0,
                      activeSheet.currency
                    )}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Métadonnées complètes */}
          <div className="rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] p-3.5 sm:p-4 space-y-2.5 text-xs sm:text-sm">
            {carryingGroup && (
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                  <Layers className="w-3.5 h-3.5" />
                  Groupe porteur
                </span>
                <span className="font-semibold text-right text-[#202020] dark:text-[#f5f5f7] truncate">
                  {carryingGroup}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                Initiée par
              </span>
              <span className="inline-flex items-center gap-2 font-semibold text-[#202020] dark:text-[#f5f5f7] min-w-0">
                {current.creator && (
                  <Avatar
                    name={current.creator.name}
                    src={current.creator.avatarUrl}
                    size="xs"
                  />
                )}
                <span className="truncate">{resolvedCreatorName}</span>
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                <Wallet className="w-3.5 h-3.5" />
                Montant
              </span>
              <span className="font-semibold tabular-nums text-right text-[#202020] dark:text-[#f5f5f7]">
                {activeSheet.amountType === 'fixed' && activeSheet.fixedAmount
                  ? `Fixe · ${formatMoney(activeSheet.fixedAmount, activeSheet.currency)}`
                  : `Montant libre (${activeSheet.currency})`}
              </span>
            </div>

            {typeof current.contribCount === 'number' && (
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                  <Users className="w-3.5 h-3.5" />
                  Contributions
                </span>
                <span className="font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7]">
                  {current.contribCount} paiement
                  {current.contribCount > 1 ? 's' : ''} confirmé
                  {current.contribCount > 1 ? 's' : ''}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                <Calendar className="w-3.5 h-3.5" />
                Créée le
              </span>
              <span className="font-semibold text-[#202020] dark:text-[#f5f5f7]">
                {formatShortDate(activeSheet.createdAt)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                <Clock className="w-3.5 h-3.5" />
                Échéance
              </span>
              <span className="font-semibold text-right text-[#202020] dark:text-[#f5f5f7]">
                {activeSheet.expiresAt
                  ? `${formatShortDate(activeSheet.expiresAt)}${
                      expired
                        ? ' (expirée)'
                        : dLeft !== null
                          ? ` · ${dLeft} j restants`
                          : ''
                    }`
                  : 'Sans date limite'}
              </span>
            </div>

            {activeSheet.approvedAt && (
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Validée le
                </span>
                <span className="font-semibold text-[#202020] dark:text-[#f5f5f7]">
                  {formatShortDate(activeSheet.approvedAt)}
                </span>
              </div>
            )}
          </div>

          {/* Actions en pied de modal */}
          {footerActions ? (
            <div className="pt-1">{footerActions}</div>
          ) : canContribute ? (
            <ActionButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                onClose();
                onContribute?.(activeSheet);
              }}
            >
              {activeSheet.visibility === 'public'
                ? 'Contribuer maintenant'
                : 'Cotiser maintenant'}
            </ActionButton>
          ) : current.isPaidFull ? (
            <div className="rounded-[18px] bg-[#c9f158]/25 dark:bg-[#c9f158]/15 px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-[#202020] dark:text-[#c9f158]">
              <Check className="w-4 h-4" />
              <span>Vous avez déjà cotisé à cette fiche</span>
            </div>
          ) : null}
        </div>
      )}
    </BottomSheetModal>
  );
};
