import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ConfirmDialogState,
  ConfirmModal,
  EmptyStateCard,
  FilterPills,
  PendingWithdrawalCard,
  RejectReasonModal,
  SurfaceCard,
  ToastBanner,
  WithdrawalRequestRow,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { WithdrawalRequest } from '../../types/round';
import { formatMoney, getOperatorMeta } from '../../utils/format';

type WithdrawTab = 'pending' | 'processing' | 'closed';

export const AdminWithdrawalsPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    refreshUsers,
    refreshDomainData,
    startWithdrawalProcessing,
    completeWithdrawal,
    rejectWithdrawal,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Décaissements · Super Administration',
    description:
      'Traitez les demandes de retrait en 2 étapes sécurisées : prise en charge (processing) puis validation finale (completed).',
    canonicalPath: '/admin/withdrawals',
    noIndex: true,
  });

  useEffect(() => {
    if (!isSuperAdmin) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [isSuperAdmin, refreshUsers, refreshDomainData]);

  const [tab, setTab] = useState<WithdrawTab>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<WithdrawalRequest | null>(
    null
  );
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const pendingList = useMemo(
    () => state.withdrawals.filter((w) => w.status === 'pending'),
    [state.withdrawals]
  );

  const processingList = useMemo(
    () => state.withdrawals.filter((w) => w.status === 'processing'),
    [state.withdrawals]
  );

  const closedList = useMemo(
    () =>
      state.withdrawals.filter(
        (w) =>
          w.status === 'completed' ||
          w.status === 'cancelled' ||
          w.status === 'rejected'
      ),
    [state.withdrawals]
  );

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé au Super Administrateur"
          description="Seul le Super Administrateur gère les fonds et valide les décaissements."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Trésorerie Centrale · Cycle en 5 statuts
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Décaissements
        </h1>
        <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
          1. Démarrez le traitement (verrouille l’annulation par
          l’administrateur du groupe) → 2. Validez une fois le transfert
          effectué.
        </p>
      </div>

      <FilterPills
        value={tab}
        onChange={setTab}
        options={[
          { id: 'pending', label: `Demandées (${pendingList.length})` },
          { id: 'processing', label: `En traitement (${processingList.length})` },
          { id: 'closed', label: `Clôturées (${closedList.length})` },
        ]}
      />

      {tab === 'pending' &&
        (pendingList.length === 0 ? (
          <EmptyStateCard
            icon={<ShieldCheck className="w-8 h-8" />}
            title="Aucune nouvelle demande de retrait"
            description="Les demandes initiées par les administrateurs de groupes apparaîtront ici."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {pendingList.map((w) => {
              const group = state.groups.find((g) => g.id === w.groupId);
              const sheet = w.sheetId
                ? state.sheets.find((s) => s.id === w.sheetId)
                : undefined;
              const requester = state.users.find((u) => u.id === w.requestedBy);
              return (
                <PendingWithdrawalCard
                  key={w.id}
                  withdrawal={w}
                  groupName={group?.name}
                  sheetTitle={sheet?.title}
                  requesterName={requester?.name}
                  wallet={w.sheetId ? state.wallets[w.sheetId] : undefined}
                  busy={busyId === w.id}
                  onStartProcessing={async () => {
                    setBusyId(w.id);
                    const res = await startWithdrawalProcessing(w.id);
                    setBusyId(null);
                    if (res.ok) {
                      setTab('processing');
                      showToast(
                        'Traitement démarré : le montant est gelé et l’annulation par le demandeur est verrouillée.'
                      );
                    } else {
                      showToast(res.error ?? 'Erreur.');
                    }
                  }}
                  onReject={() => setRejectTarget(w)}
                />
              );
            })}
          </div>
        ))}

      {tab === 'processing' &&
        (processingList.length === 0 ? (
          <EmptyStateCard
            icon={<ShieldCheck className="w-8 h-8" />}
            title="Aucun décaissement en cours de traitement"
            description="Démarrez le traitement d’une demande en attente pour la retrouver ici."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {processingList.map((w) => {
              const group = state.groups.find((g) => g.id === w.groupId);
              const sheet = w.sheetId
                ? state.sheets.find((s) => s.id === w.sheetId)
                : undefined;
              const requester = state.users.find((u) => u.id === w.requestedBy);
              return (
                <PendingWithdrawalCard
                  key={w.id}
                  withdrawal={w}
                  groupName={group?.name}
                  sheetTitle={sheet?.title}
                  requesterName={requester?.name}
                  wallet={w.sheetId ? state.wallets[w.sheetId] : undefined}
                  busy={busyId === w.id}
                  onComplete={() =>
                    setConfirmDialog({
                      title: 'Exécuter le transfert B2C MaishaPay Live ?',
                      description: `Cette action va déclencher un transfert Mobile Money réel de ${formatMoney(w.amount, w.currency)} vers ${w.destinationPhone} (${getOperatorMeta(w.operator).label}) via MaishaPay B2C et débiter le Grand Livre.`,
                      confirmLabel: 'Confirmer le virement B2C',
                      tone: 'warning',
                      onConfirm: async () => {
                        setBusyId(w.id);
                        const res = await completeWithdrawal(w.id);
                        setBusyId(null);
                        showToast(
                          res.ok
                            ? 'Transfert B2C MaishaPay exécuté et débit inscrit au Grand Livre !'
                            : (res.error ?? 'Erreur B2C MaishaPay.')
                        );
                      },
                    })
                  }
                  onReject={() => setRejectTarget(w)}
                />
              );
            })}
          </div>
        ))}

      {tab === 'closed' && (
        <SurfaceCard tone="white" padding="md">
          {closedList.length === 0 ? (
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-6 text-center">
              Aucun décaissement clôturé pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
              {closedList.map((w) => (
                <WithdrawalRequestRow
                  key={w.id}
                  withdrawal={w}
                  groupName={state.groups.find((g) => g.id === w.groupId)?.name}
                  sheetTitle={
                    w.sheetId
                      ? state.sheets.find((s) => s.id === w.sheetId)?.title
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </SurfaceCard>
      )}

      <RejectReasonModal
        open={Boolean(rejectTarget)}
        targetTitle={
          rejectTarget
            ? state.groups.find((g) => g.id === rejectTarget.groupId)?.name ??
              'Demande de retrait'
            : ''
        }
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          setBusyId(rejectTarget.id);
          const res = await rejectWithdrawal(rejectTarget.id, reason);
          setBusyId(null);
          if (!res.ok) {
            showToast(res.error ?? 'Motif requis.');
            return;
          }
          showToast('Demande de décaissement refusée et solde libéré.');
          setRejectTarget(null);
        }}
      />
      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
