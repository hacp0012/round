import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ConfirmDialogState,
  ConfirmModal,
  EmptyStateCard,
  KpiCard,
  LedgerEntryRow,
  RequestWithdrawalModal,
  SurfaceCard,
  ToastBanner,
  WalletSummaryRow,
  WithdrawalRequestRow,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet, WithdrawalRequest } from '../../types/round';
import { formatMoney } from '../../utils/format';

export const GroupAdminWithdrawalsPage: React.FC = () => {
  const {
    state,
    currentUser,
    managedGroups,
    refreshUsers,
    refreshDomainData,
    requestWithdrawal,
    cancelWithdrawal,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Trésorerie & Retraits · Admin de Groupe',
    description:
      'Suivez vos soldes nets par groupe, demandez un décaissement et suivez le statut en temps réel.',
    canonicalPath: '/group-admin/withdrawals',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

  const [withdrawTarget, setWithdrawTarget] = useState<{
    sheet: ContributionSheet;
    available: number;
  } | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const managedIds = useMemo(
    () => new Set(managedGroups.map((g) => g.id)),
    [managedGroups]
  );

  const managedSheets = useMemo(
    () => state.sheets.filter((s) => managedIds.has(s.groupId)),
    [state.sheets, managedIds]
  );

  const managedSheetIds = useMemo(
    () => new Set(managedSheets.map((s) => s.id)),
    [managedSheets]
  );

  const myWithdrawals = useMemo(
    () => state.withdrawals.filter((w) => managedIds.has(w.groupId)),
    [state.withdrawals, managedIds]
  );

  const myLedger = useMemo(
    () => state.ledger.filter((l) => managedSheetIds.has(l.sheetId)),
    [state.ledger, managedSheetIds]
  );

  if (!currentUser || managedGroups.length === 0) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<Briefcase className="w-8 h-8" />}
          title="Aucun groupe administré"
          description="Cette page est réservée aux administrateurs de groupes."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  const totalNetUsd = managedSheets
    .filter((s) => s.currency === 'USD')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.netBalance ?? 0), 0);
  const totalNetCdf = managedSheets
    .filter((s) => s.currency === 'CDF')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.netBalance ?? 0), 0);

  const handleCancel = (w: WithdrawalRequest) => {
    setConfirmDialog({
      title: 'Annuler cette demande de retrait ?',
      description: `La demande de ${formatMoney(w.amount, w.currency)} sera annulée (uniquement possible avant la prise en charge par le Super Administrateur).`,
      confirmLabel: 'Annuler la demande',
      tone: 'warning',
      onConfirm: async () => {
        setCancellingId(w.id);
        const res = await cancelWithdrawal(w.id);
        setCancellingId(null);
        showToast(
          res.ok
            ? 'Demande de retrait annulée.'
            : (res.error ?? 'Annulation impossible.')
        );
      },
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Admin de Groupe · Trésorerie consolidée
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Trésorerie & Retraits
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <KpiCard
          tone="lime"
          label="Solde net disponible (USD)"
          value={formatMoney(totalNetUsd, 'USD')}
          helper="Après déduction des frais agrégateur (2,5 %)"
        />
        <KpiCard
          tone="dark"
          label="Solde net disponible (CDF)"
          value={formatMoney(totalNetCdf, 'CDF')}
          helper="Décaissements exécutés par le Super Administrateur"
        />
      </div>

      <SurfaceCard tone="white" padding="md">
        <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] mb-4">
          Portefeuilles par fiche
        </h2>
        {managedSheets.length === 0 ? (
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-3">
            Aucune fiche enregistrée sur vos groupes.
          </p>
        ) : (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {managedSheets.map((s) => {
              const w = state.wallets[s.id];
              if (!w) return null;
              const lockedAmt = myWithdrawals
                .filter(
                  (x) =>
                    x.sheetId === s.id &&
                    (x.status === 'pending' || x.status === 'processing')
                )
                .reduce((a, b) => a + b.amount, 0);
              const avail = Math.max(0, w.netBalance - lockedAmt);
              return (
                <WalletSummaryRow
                  key={s.id}
                  sheet={s}
                  wallet={w}
                  availableBalance={avail}
                  onRequestWithdraw={(sheet, available) =>
                    setWithdrawTarget({ sheet, available })
                  }
                />
              );
            })}
          </div>
        )}
      </SurfaceCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
        <SurfaceCard tone="white" padding="md">
          <h3 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] mb-1">
            Mes demandes de retrait ({myWithdrawals.length})
          </h3>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-3">
            Annulation possible uniquement au statut <strong>Demandée</strong>{' '}
            (verrouillée dès <strong>En traitement</strong>).
          </p>
          {myWithdrawals.length === 0 ? (
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-4">
              Aucune demande de décaissement.
            </p>
          ) : (
            <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
              {myWithdrawals.map((w) => (
                <WithdrawalRequestRow
                  key={w.id}
                  withdrawal={w}
                  groupName={
                    state.groups.find((g) => g.id === w.groupId)?.name
                  }
                  sheetTitle={
                    w.sheetId
                      ? state.sheets.find((s) => s.id === w.sheetId)?.title
                      : undefined
                  }
                  canCancel={w.requestedBy === currentUser.id}
                  cancelling={cancellingId === w.id}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard tone="white" padding="md">
          <h3 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] mb-3">
            Grand Livre de mes groupes
          </h3>
          {myLedger.length === 0 ? (
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-4">
              Aucune écriture comptable enregistrée pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06] max-h-80 overflow-y-auto no-scrollbar">
              {myLedger.slice(0, 15).map((entry) => (
                <LedgerEntryRow key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      <RequestWithdrawalModal
        sheet={withdrawTarget?.sheet ?? null}
        availableBalance={withdrawTarget?.available ?? 0}
        defaultPhone={currentUser.phone}
        onClose={() => setWithdrawTarget(null)}
        onSubmit={async (amount, destinationPhone) => {
          if (!withdrawTarget) return;
          const res = await requestWithdrawal({
            groupId: withdrawTarget.sheet.groupId,
            sheetId: withdrawTarget.sheet.id,
            amount,
            currency: withdrawTarget.sheet.currency,
            destinationPhone,
          });
          if (!res.ok) {
            showToast(res.error ?? 'Demande refusée.');
            return;
          }
          setWithdrawTarget(null);
          showToast(
            'Demande envoyée au Super Administrateur. Vous pouvez l’annuler tant que le traitement n’a pas démarré.'
          );
        }}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
