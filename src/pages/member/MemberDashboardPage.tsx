import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Briefcase, ChevronRight, Shield } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  BalanceSummaryCard,
  CardsSkeletonGrid,
  EmptyStateCard,
  IconButton,
  InvitationCard,
  PendingContributionRow,
  ReceiptModal,
  RoundVisualCard,
  SheetDetailModal,
  SurfaceCard,
  ToastBanner,
  TransactionRow,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Contribution, ContributionSheet } from '../../types/round';
import { isExpired } from '../../utils/format';

interface MemberDashboardPageProps {
  onContribute: (sheet: ContributionSheet) => void;
}

export const MemberDashboardPage: React.FC<MemberDashboardPageProps> = ({
  onContribute,
}) => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    isGroupAdmin,
    managedGroups,
    unreadNotificationsCount,
    isDomainLoading,
    refreshUsers,
    refreshDomainData,
    respondToInvitation,
    verifyPayment,
    updateUserPreferences,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Accueil Membre',
    description:
      'Consultez vos groupes, invitations en attente, cotisations à régler et transactions récentes sur Round.',
    canonicalPath: '/member',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

  const [selectedReceipt, setSelectedReceipt] = useState<Contribution | null>(
    null
  );
  const [selectedSheet, setSelectedSheet] = useState<ContributionSheet | null>(
    null
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const myMemberships = useMemo(
    () =>
      currentUser
        ? state.groupMembers.filter((m) => m.userId === currentUser.id)
        : [],
    [state.groupMembers, currentUser]
  );

  const activeGroupIds = useMemo(
    () =>
      new Set(
        myMemberships.filter((m) => m.status === 'active').map((m) => m.groupId)
      ),
    [myMemberships]
  );

  const pendingInvitations = useMemo(
    () => myMemberships.filter((m) => m.status === 'invited'),
    [myMemberships]
  );

  const myGroups = useMemo(
    () => state.groups.filter((g) => activeGroupIds.has(g.id)),
    [state.groups, activeGroupIds]
  );

  const myContributions = useMemo(
    () =>
      currentUser
        ? state.contributions.filter((c) => c.userId === currentUser.id)
        : [],
    [state.contributions, currentUser]
  );

  const myTotalPaidUsd = useMemo(
    () =>
      myContributions
        .filter((c) => c.currency === 'USD' && c.paymentStatus === 'completed')
        .reduce((acc, c) => acc + c.amount, 0),
    [myContributions]
  );

  const myTotalPaidCdf = useMemo(
    () =>
      myContributions
        .filter((c) => c.currency === 'CDF' && c.paymentStatus === 'completed')
        .reduce((acc, c) => acc + c.amount, 0),
    [myContributions]
  );

  const hasUserPaidSheet = (sheetId: string) =>
    myContributions.some(
      (c) => c.sheetId === sheetId && c.paymentStatus === 'completed'
    );

  const unpaidSheets = useMemo(() => {
    return state.sheets
      .filter((s) => {
        if (s.status !== 'active' || isExpired(s.expiresAt)) return false;
        if (!activeGroupIds.has(s.groupId)) return false;
        return !hasUserPaidSheet(s.id);
      })
      .sort((a, b) => Number(b.isMandatory) - Number(a.isMandatory));
  }, [state.sheets, activeGroupIds, myContributions]);

  const nextPayableSheet =
    unpaidSheets[0] ??
    state.sheets.find(
      (s) =>
        s.visibility === 'public' &&
        s.status === 'active' &&
        !isExpired(s.expiresAt)
    ) ??
    null;

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          title="Connectez-vous à votre Espace Membre"
          description="Accédez à vos groupes, invitations, cotisations à régler et reçus Mobile Money."
          actionLabel="Se connecter ou s’inscrire"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  const hideAmounts = currentUser.hideAmounts ?? false;

  const getSheetTitle = (sheetId: string) =>
    state.sheets.find((s) => s.id === sheetId)?.title ?? 'Cotisation';

  const handleRespondInvite = async (
    membershipId: string,
    accept: boolean,
    groupName: string
  ) => {
    const res = await respondToInvitation(membershipId, accept);
    if (!res.ok) {
      showToast(res.error ?? 'Impossible de répondre à cette invitation.');
      return;
    }
    showToast(
      accept
        ? `Vous avez rejoint le groupe « ${groupName} » !`
        : `Invitation pour « ${groupName} » refusée.`
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Bonjour {currentUser.name.split(' ')[0]} · Espace Membre
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            Tableau de bord
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {isGroupAdmin && (
            <ActionButton
              variant="white"
              size="md"
              onClick={() => navigate('/group-admin')}
              className="hidden sm:inline-flex"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Gestion de mes groupes ({managedGroups.length})</span>
            </ActionButton>
          )}
          {isSuperAdmin && (
            <ActionButton
              variant="primary"
              size="md"
              onClick={() => navigate('/admin')}
              className="hidden sm:inline-flex"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Administration</span>
            </ActionButton>
          )}
          <IconButton
            tone="white"
            onClick={() => navigate('/member/notifications')}
            aria-label="Centre de notifications"
            className="relative"
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#c9f158] text-[#202020] text-[10px] font-bold flex items-center justify-center ring-2 ring-[#f2f3f5] dark:ring-[#111113]">
                {unreadNotificationsCount}
              </span>
            )}
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
        <div className="lg:col-span-5 space-y-3.5 sm:space-y-5">
          <BalanceSummaryCard
            totalUsd={myTotalPaidUsd}
            totalCdf={myTotalPaidCdf}
            hideAmounts={hideAmounts}
            onToggleHide={() => {
              void updateUserPreferences({ hideAmounts: !hideAmounts });
            }}
            ctaLabel={
              unpaidSheets.length > 0
                ? 'Payer une cotisation'
                : 'Contribuer à une cagnotte'
            }
            ctaDisabled={!nextPayableSheet}
            onCtaClick={() =>
              nextPayableSheet && onContribute(nextPayableSheet)
            }
          />

          {pendingInvitations.length > 0 && (
            <SurfaceCard tone="white" padding="md" className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                  Invitation{pendingInvitations.length > 1 ? 's' : ''} en
                  attente ({pendingInvitations.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/member/notifications')}
                  className="text-xs font-semibold text-[#202020]/55 hover:text-[#202020] dark:text-[#f5f5f7]/60 dark:hover:text-[#f5f5f7]"
                >
                  Notifications
                </button>
              </div>

              {pendingInvitations.map((inv) => {
                const grp = state.groups.find((g) => g.id === inv.groupId);
                const inviter = state.users.find((u) => u.id === inv.invitedBy);
                if (!grp) return null;
                return (
                  <InvitationCard
                    key={inv.id}
                    invitation={inv}
                    group={grp}
                    inviterName={inviter?.name ?? 'l’administrateur du groupe'}
                    variant="compact"
                    onAccept={() =>
                      void handleRespondInvite(inv.id, true, grp.name)
                    }
                    onDecline={() =>
                      void handleRespondInvite(inv.id, false, grp.name)
                    }
                  />
                );
              })}
            </SurfaceCard>
          )}

          {isGroupAdmin && (
            <button
              type="button"
              onClick={() => navigate('/group-admin')}
              className="sm:hidden w-full bg-white dark:bg-[#1c1c1f] rounded-[22px] px-4 py-3.5 flex items-center justify-between text-left active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#c9f158] flex items-center justify-center text-[#202020]">
                  <Briefcase className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                    Gestion de mes groupes ({managedGroups.length})
                  </p>
                  <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
                    Inviter, fiches, suivi des paiements et retraits
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40" />
            </button>
          )}

          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="sm:hidden w-full bg-[#202020] dark:bg-[#c9f158] text-white dark:text-[#141416] rounded-[22px] px-4 py-3.5 flex items-center justify-between text-left active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#c9f158] dark:bg-[#141416] flex items-center justify-center text-[#202020] dark:text-[#c9f158]">
                  <Shield className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-bold">Super Administration</p>
                  <p className="text-xs opacity-75">
                    Groupes, modération, décaissements et utilisateurs
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-70" />
            </button>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          <section>
            <div className="flex items-center justify-between mb-2.5 sm:mb-3">
              <h2 className="text-[17px] font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
                Mes groupes actifs ({myGroups.length})
              </h2>
              <button
                type="button"
                onClick={() => navigate('/member/groups')}
                className="text-xs font-semibold text-[#202020]/55 hover:text-[#202020] dark:text-[#f5f5f7]/60 dark:hover:text-[#f5f5f7]"
              >
                Tout voir
              </button>
            </div>

            {isDomainLoading && myGroups.length === 0 ? (
              <CardsSkeletonGrid count={2} />
            ) : myGroups.length === 0 ? (
              <EmptyStateCard
                title="Aucun groupe actif pour le moment"
                description="Acceptez une invitation dans vos notifications ou utilisez un lien de partage pour rejoindre un groupe."
              />
            ) : (
              <div className="flex lg:grid lg:grid-cols-2 gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar pb-1 -mx-3 px-3 lg:mx-0 lg:px-0">
                {myGroups.map((group) => {
                  const activeCount = state.groupMembers.filter(
                    (m) => m.groupId === group.id && m.status === 'active'
                  ).length;
                  const activeSheets = state.sheets.filter(
                    (s) =>
                      s.groupId === group.id &&
                      s.status === 'active' &&
                      !isExpired(s.expiresAt)
                  ).length;
                  return (
                    <div
                      key={group.id}
                      className="min-w-[272px] sm:min-w-[300px] lg:min-w-0 shrink-0"
                    >
                      <RoundVisualCard
                        variant={group.theme ?? 'lime'}
                        logoUrl={group.logoUrl}
                        title={group.name}
                        subtitle={`${activeCount} membre${activeCount > 1 ? 's' : ''} actif${activeCount > 1 ? 's' : ''}`}
                        bottomMeta={`${activeSheets} fiche${activeSheets > 1 ? 's' : ''} en cours`}
                        actionLabel="Ouvrir"
                        onAction={() => navigate(`/member/groups/${group.id}`)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <SurfaceCard tone="white" padding="md">
            <div className="flex items-center justify-between mb-2.5 sm:mb-4">
              <h2 className="text-[17px] font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
                Cotisations à régler
              </h2>
              <span className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums">
                {unpaidSheets.length} en attente
              </span>
            </div>

            {unpaidSheets.length === 0 ? (
              <EmptyStateCard
                tone="canvas"
                title="Vous êtes à jour sur toutes vos cotisations !"
                description="Explorez les cagnottes publiques pour soutenir d’autres collectes."
                actionLabel="Voir les cagnottes publiques"
                onAction={() => navigate('/member/cagnottes')}
              />
            ) : (
              <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
                {unpaidSheets.map((sheet) => (
                  <PendingContributionRow
                    key={sheet.id}
                    sheet={sheet}
                    groupName={
                      state.groups.find((g) => g.id === sheet.groupId)?.name ??
                      sheet.groupName ??
                      'Groupe'
                    }
                    onSelect={setSelectedSheet}
                    onContribute={onContribute}
                  />
                ))}
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard tone="white" padding="md">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <h2 className="text-[17px] font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
                Dernières transactions
              </h2>
              <button
                type="button"
                onClick={() => navigate('/member/activity')}
                className="text-xs font-semibold text-[#202020]/55 hover:text-[#202020] dark:text-[#f5f5f7]/60 dark:hover:text-[#f5f5f7]"
              >
                Historique
              </button>
            </div>
            {myContributions.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-4 text-center">
                Aucune transaction enregistrée pour le moment.
              </p>
            ) : (
              <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
                {myContributions.slice(0, 4).map((c) => (
                  <TransactionRow
                    key={c.id}
                    contribution={c}
                    sheetTitle={getSheetTitle(c.sheetId)}
                    onSelect={setSelectedReceipt}
                  />
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>

      <SheetDetailModal
        sheet={selectedSheet}
        groupName={
          selectedSheet
            ? (state.groups.find((g) => g.id === selectedSheet.groupId)?.name ??
              selectedSheet.groupName)
            : undefined
        }
        creator={
          selectedSheet
            ? state.users.find((u) => u.id === selectedSheet.creatorId)
            : undefined
        }
        collected={
          selectedSheet
            ? (state.wallets[selectedSheet.id]?.grossCollected ?? 0)
            : 0
        }
        contribCount={
          selectedSheet
            ? state.contributions.filter(
                (c) =>
                  c.sheetId === selectedSheet.id &&
                  c.paymentStatus === 'completed'
              ).length
            : 0
        }
        onClose={() => setSelectedSheet(null)}
        onContribute={onContribute}
      />

      <ReceiptModal
        receipt={selectedReceipt}
        sheetTitle={
          selectedReceipt ? getSheetTitle(selectedReceipt.sheetId) : ''
        }
        onClose={() => setSelectedReceipt(null)}
        onVerifyPending={(txRef) => {
          void (async () => {
            const res = await verifyPayment(txRef);
            if (!res.ok || !res.data) {
              showToast(res.error ?? 'Impossible de vérifier ce paiement.');
              return;
            }
            setSelectedReceipt(res.data.contribution);
            showToast(
              res.data.message ??
                (res.data.outcome === 'completed'
                  ? 'Paiement confirmé par MaishaPay !'
                  : 'Statut mis à jour.')
            );
          })();
        }}
      />
    </div>
  );
};
