import React, { useEffect, useMemo, useState } from 'react';
import { Check, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  EmptyStateCard,
  FilterPills,
  PendingSheetModerationCard,
  RejectReasonModal,
  SheetDetailModal,
  StatusBadge,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet } from '../../types/round';
import { formatMoney, formatShortDate } from '../../utils/format';

type ModTab = 'pending' | 'history';

export const AdminModerationPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    refreshUsers,
    refreshDomainData,
    moderatePublicSheet,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Modération des fiches publiques · Super Administration',
    description:
      'Autorisez ou rejetez les fiches de cotisation publiques soumises par les administrateurs de groupes avant publication.',
    canonicalPath: '/admin/moderation',
    noIndex: true,
  });

  useEffect(() => {
    if (!isSuperAdmin) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [isSuperAdmin, refreshUsers, refreshDomainData]);

  const [tab, setTab] = useState<ModTab>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ContributionSheet | null>(
    null
  );
  const [detailSheet, setDetailSheet] = useState<ContributionSheet | null>(
    null
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const pendingPublicSheets = useMemo(
    () =>
      state.sheets.filter(
        (s) => s.visibility === 'public' && s.status === 'pending_approval'
      ),
    [state.sheets]
  );

  const reviewedPublicSheets = useMemo(
    () =>
      state.sheets.filter(
        (s) =>
          s.visibility === 'public' &&
          (s.status === 'active' ||
            s.status === 'rejected' ||
            s.status === 'closed')
      ),
    [state.sheets]
  );

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé au Super Administrateur"
          description="Seul le Super Administrateur peut autoriser la publication d’une fiche publique."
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
          Gouvernance · Validation préalable obligatoire
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Fiches publiques
        </h1>
        <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
          Toute fiche publique appartient à un groupe et doit recevoir votre
          approbation avant d’apparaître sur l’Espace Public.
        </p>
      </div>

      <FilterPills
        value={tab}
        onChange={setTab}
        options={[
          { id: 'pending', label: `En attente (${pendingPublicSheets.length})` },
          { id: 'history', label: `Historique (${reviewedPublicSheets.length})` },
        ]}
      />

      {tab === 'pending' &&
        (pendingPublicSheets.length === 0 ? (
          <EmptyStateCard
            icon={<ShieldCheck className="w-8 h-8" />}
            title="Aucune fiche publique en attente"
            description="Les nouvelles demandes de publication soumises par les administrateurs de groupes apparaîtront ici."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {pendingPublicSheets.map((sheet) => {
              const creator = state.users.find((u) => u.id === sheet.creatorId);
              const group = state.groups.find((g) => g.id === sheet.groupId);
              return (
                <PendingSheetModerationCard
                  key={sheet.id}
                  sheet={sheet}
                  groupName={group?.name ?? sheet.groupName}
                  creatorName={creator?.name ?? 'Admin du groupe'}
                  busy={busyId === sheet.id}
                  onSelect={setDetailSheet}
                  onApprove={async () => {
                    setBusyId(sheet.id);
                    const res = await moderatePublicSheet(sheet.id, true);
                    setBusyId(null);
                    showToast(
                      res.ok
                        ? `Fiche « ${sheet.title} » approuvée et publiée sur l’Espace Public !`
                        : (res.error ?? 'Erreur.')
                    );
                  }}
                  onReject={() => setRejectTarget(sheet)}
                />
              );
            })}
          </div>
        ))}

      {tab === 'history' && (
        <SurfaceCard tone="white" padding="md">
          {reviewedPublicSheets.length === 0 ? (
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-6 text-center">
              Aucune fiche publique modérée pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
              {reviewedPublicSheets.map((sheet) => {
                const group = state.groups.find((g) => g.id === sheet.groupId);
                return (
                  <div
                    key={sheet.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setDetailSheet(sheet)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDetailSheet(sheet);
                      }
                    }}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer rounded-xl -mx-2 px-2 hover:bg-[#f2f3f5]/70 dark:hover:bg-[#252529]/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
                        {sheet.title}
                      </p>
                      <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
                        Groupe : {group?.name ?? sheet.groupName ?? '—'} ·{' '}
                        {sheet.targetAmount
                          ? formatMoney(sheet.targetAmount, sheet.currency)
                          : sheet.currency}{' '}
                        · {formatShortDate(sheet.createdAt)}
                      </p>
                      {sheet.rejectionReason && (
                        <p className="text-xs text-[#dc2626] dark:text-red-400 mt-0.5">
                          Motif : {sheet.rejectionReason}
                        </p>
                      )}
                    </div>
                    <StatusBadge
                      label={
                        sheet.status === 'active'
                          ? 'Publiée'
                          : sheet.status === 'rejected'
                            ? 'Rejetée'
                            : 'Clôturée'
                      }
                      tone={
                        sheet.status === 'active'
                          ? 'lime'
                          : sheet.status === 'rejected'
                            ? 'danger'
                            : 'neutral'
                      }
                      size="sm"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </SurfaceCard>
      )}

      <SheetDetailModal
        sheet={detailSheet}
        groupName={
          detailSheet
            ? (state.groups.find((g) => g.id === detailSheet.groupId)?.name ??
              detailSheet.groupName)
            : undefined
        }
        creator={
          detailSheet
            ? state.users.find((u) => u.id === detailSheet.creatorId)
            : undefined
        }
        wallet={detailSheet ? state.wallets[detailSheet.id] : undefined}
        contribCount={
          detailSheet
            ? state.contributions.filter(
                (c) =>
                  c.sheetId === detailSheet.id &&
                  c.paymentStatus === 'completed'
              ).length
            : 0
        }
        showWalletBreakdown={detailSheet?.status !== 'pending_approval'}
        onClose={() => setDetailSheet(null)}
        footerActions={
          detailSheet && detailSheet.status === 'pending_approval' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <ActionButton
                variant="lime"
                size="md"
                loading={busyId === detailSheet.id}
                onClick={async () => {
                  const target = detailSheet;
                  setBusyId(target.id);
                  const res = await moderatePublicSheet(target.id, true);
                  setBusyId(null);
                  if (res.ok) {
                    setDetailSheet(null);
                  }
                  showToast(
                    res.ok
                      ? `Fiche « ${target.title} » approuvée et publiée sur l’Espace Public !`
                      : (res.error ?? 'Erreur.')
                  );
                }}
              >
                <Check className="w-4 h-4" />
                <span>Approuver</span>
              </ActionButton>
              <ActionButton
                variant="secondary"
                size="md"
                disabled={busyId === detailSheet.id}
                onClick={() => {
                  const target = detailSheet;
                  setDetailSheet(null);
                  setRejectTarget(target);
                }}
                className="text-[#dc2626] dark:text-red-400"
              >
                Rejeter (motif)
              </ActionButton>
            </div>
          ) : undefined
        }
      />

      <RejectReasonModal
        open={Boolean(rejectTarget)}
        targetTitle={rejectTarget?.title ?? ''}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          setBusyId(rejectTarget.id);
          const res = await moderatePublicSheet(rejectTarget.id, false, reason);
          setBusyId(null);
          if (!res.ok) {
            showToast(res.error ?? 'Motif requis.');
            return;
          }
          showToast(`Fiche « ${rejectTarget.title} » rejetée avec motif.`);
          setRejectTarget(null);
        }}
      />
    </div>
  );
};
