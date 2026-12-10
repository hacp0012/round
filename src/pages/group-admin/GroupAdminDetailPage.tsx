import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Edit3,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import {
  ActionButton,
  Avatar,
  ConfirmDialogState,
  ConfirmModal,
  CreateSheetModal,
  EditGroupModal,
  EditSheetModal,
  EmptyStateCard,
  FilterPills,
  GroupMembersPanel,
  KpiCard,
  ManagerSheetCard,
  PaymentTrackingModal,
  RequestWithdrawalModal,
  SheetDetailModal,
  StatusBadge,
  SurfaceCard,
  ToastBanner,
  WalletSummaryRow,
  WithdrawalRequestRow,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet, WithdrawalRequest } from '../../types/round';
import { formatMoney } from '../../utils/format';

type DetailTab = 'overview' | 'members' | 'withdrawals';

export const GroupAdminDetailPage: React.FC = () => {
  const { groupId = '' } = useParams<{ groupId: string }>();
  const {
    state,
    currentUser,
    managedGroups,
    isGroupAdminOf,
    refreshUsers,
    refreshDomainData,
    updateGroup,
    ensureGroupInviteCode,
    inviteMemberToGroup,
    cancelInvitation,
    removeMemberFromGroup,
    createSheet,
    publishDraftSheet,
    updateSheet,
    closeSheet,
    deleteSheet,
    requestWithdrawal,
    cancelWithdrawal,
  } = useRound();
  const navigate = useNavigate();

  const group = state.groups.find((g) => g.id === groupId) ?? null;

  usePageSeo({
    title: group ? `${group.name} · Admin de Groupe` : 'Administration de groupe',
    description:
      'Modifiez les informations du groupe, invitez des membres, créez des fiches privées ou publiques, suivez les cotisations et demandez des retraits.',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, groupId, refreshUsers, refreshDomainData]);

  const [tab, setTab] = useState<DetailTab>('overview');
  const [memberSearch, setMemberSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingGroupOpen, setEditingGroupOpen] = useState(false);
  const [showSheetModal, setShowSheetModal] = useState(false);
  const [editingSheet, setEditingSheet] = useState<ContributionSheet | null>(
    null
  );
  const [trackingSheet, setTrackingSheet] = useState<ContributionSheet | null>(
    null
  );
  const [detailSheet, setDetailSheet] = useState<ContributionSheet | null>(
    null
  );
  const [withdrawTarget, setWithdrawTarget] = useState<{
    sheet: ContributionSheet;
    available: number;
  } | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const groupMemberships = useMemo(
    () => state.groupMembers.filter((m) => m.groupId === groupId),
    [state.groupMembers, groupId]
  );

  const activeMembers = useMemo(
    () => groupMemberships.filter((m) => m.status === 'active'),
    [groupMemberships]
  );

  const invitableUsers = useMemo(() => {
    const taken = new Set(
      groupMemberships
        .filter((m) => m.status === 'active' || m.status === 'invited')
        .map((m) => m.userId)
    );
    return state.users.filter((u) => {
      if (u.status !== 'active' || taken.has(u.id)) return false;
      if (!memberSearch.trim()) return true;
      const q = memberSearch.trim().toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [groupMemberships, state.users, memberSearch]);

  const groupSheets = useMemo(
    () => state.sheets.filter((s) => s.groupId === groupId),
    [state.sheets, groupId]
  );

  const groupWithdrawals = useMemo(
    () => state.withdrawals.filter((w) => w.groupId === groupId),
    [state.withdrawals, groupId]
  );

  // Suivi financier consolidé par membre (Qui a payé / Qui doit payer)
  const memberPaymentMatrix = useMemo(() => {
    const activeFixedSheets = groupSheets.filter(
      (s) => s.status === 'active' && s.amountType === 'fixed' && s.fixedAmount
    );
    const groupSheetIds = new Set(groupSheets.map((s) => s.id));

    return activeMembers
      .map((m) => {
        const user = state.users.find((u) => u.id === m.userId);
        if (!user) return null;
        const userContribs = state.contributions.filter(
          (c) =>
            groupSheetIds.has(c.sheetId) &&
            c.userId === user.id &&
            c.paymentStatus === 'completed'
        );
        const paidUsd = userContribs
          .filter((c) => c.currency === 'USD')
          .reduce((acc, c) => acc + c.amount, 0);
        const paidCdf = userContribs
          .filter((c) => c.currency === 'CDF')
          .reduce((acc, c) => acc + c.amount, 0);

        const unpaidCount = activeFixedSheets.filter((s) => {
          const paidOnSheet = userContribs
            .filter((c) => c.sheetId === s.id)
            .reduce((acc, c) => acc + c.amount, 0);
          return paidOnSheet < (s.fixedAmount ?? 0);
        }).length;

        return {
          membership: m,
          user,
          paidUsd,
          paidCdf,
          unpaidCount,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [activeMembers, state.users, state.contributions, groupSheets]);

  if (!currentUser || !group || !isGroupAdminOf(group.id)) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé à l’administrateur de ce groupe"
          description="Seul l’administrateur principal désigné pour ce groupe peut accéder à son panneau de gestion."
          actionLabel="Retour à mes groupes administrés"
          onAction={() => navigate('/group-admin')}
        />
      </div>
    );
  }

  const totalCollectedUsd = groupSheets
    .filter((s) => s.currency === 'USD')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.grossCollected ?? 0), 0);
  const totalCollectedCdf = groupSheets
    .filter((s) => s.currency === 'CDF')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.grossCollected ?? 0), 0);
  const netUsd = groupSheets
    .filter((s) => s.currency === 'USD')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.netBalance ?? 0), 0);

  const handleCancelWithdrawal = (w: WithdrawalRequest) => {
    setConfirmDialog({
      title: 'Annuler cette demande de retrait ?',
      description: `La demande de ${formatMoney(w.amount, w.currency)} sera annulée et le montant redeviendra disponible.`,
      confirmLabel: 'Annuler la demande',
      tone: 'warning',
      onConfirm: async () => {
        setCancellingId(w.id);
        const res = await cancelWithdrawal(w.id);
        setCancellingId(null);
        showToast(
          res.ok
            ? 'Demande de retrait annulée.'
            : (res.error ?? 'Impossible d’annuler cette demande.')
        );
      },
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      {/* Header du groupe */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/group-admin')}
            aria-label="Retour aux groupes administrés"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#1c1c1f] flex items-center justify-center text-[#202020] dark:text-[#f5f5f7] shrink-0 mt-0.5 hover:bg-[#e7e9ed] dark:hover:bg-[#27272b] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 min-w-0">
            {group.logoUrl ? (
              <img
                src={group.logoUrl}
                alt={group.name}
                className="w-12 h-12 rounded-2xl object-cover shrink-0 bg-white dark:bg-[#1c1c1f]"
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center font-bold text-base ${
                  group.theme === 'dark'
                    ? 'bg-[#202020] text-[#c9f158]'
                    : 'bg-[#c9f158] text-[#202020]'
                }`}
              >
                {group.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
                Administration du groupe · {activeMembers.length} membre
                {activeMembers.length > 1 ? 's' : ''} actif
                {activeMembers.length > 1 ? 's' : ''}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] truncate">
                {group.name}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ActionButton
            variant="white"
            size="md"
            onClick={() => setEditingGroupOpen(true)}
          >
            <Edit3 className="w-4 h-4" />
            <span>Infos & Style</span>
          </ActionButton>
          <ActionButton
            variant="primary"
            size="md"
            onClick={() => setShowSheetModal(true)}
          >
            <Plus className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
            <span>Nouvelle fiche</span>
          </ActionButton>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <KpiCard
          tone="lime"
          label="Total collecté USD"
          value={formatMoney(totalCollectedUsd, 'USD')}
          helper={`Solde net : ${formatMoney(netUsd, 'USD')}`}
        />
        <KpiCard
          tone="white"
          label="Total collecté CDF"
          value={formatMoney(totalCollectedCdf, 'CDF')}
          helper={`${groupSheets.length} fiche(s) dans ce groupe`}
        />
        <KpiCard
          tone="dark"
          label="Retraits en cours"
          value={String(
            groupWithdrawals.filter(
              (w) => w.status === 'pending' || w.status === 'processing'
            ).length
          )}
          helper={`${groupWithdrawals.filter((w) => w.status === 'completed').length} décaissé(s)`}
        />
      </div>

      <FilterPills
        value={tab}
        onChange={setTab}
        options={[
          { id: 'overview', label: `Fiches & Suivi (${groupSheets.length})` },
          { id: 'members', label: `Membres & Invitations (${activeMembers.length})` },
          { id: 'withdrawals', label: `Décaissements (${groupWithdrawals.length})` },
        ]}
      />

      {/* TAB 1: FICHES & SUIVI FINANCIER */}
      {tab === 'overview' && (
        <div className="space-y-4 sm:space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                Fiches de cotisation du groupe ({groupSheets.length})
              </h2>
            </div>

            {groupSheets.length === 0 ? (
              <EmptyStateCard
                title="Aucune fiche créée pour ce groupe"
                description="Créez une fiche privée (active immédiatement) ou une fiche publique rattachée à ce groupe (soumise à approbation Super Admin)."
                actionLabel="Créer une fiche"
                onAction={() => setShowSheetModal(true)}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {groupSheets.map((sheet) => (
                  <ManagerSheetCard
                    key={sheet.id}
                    sheet={sheet}
                    wallet={state.wallets[sheet.id]}
                    groupName={group.name}
                    onSelect={setDetailSheet}
                    onTrackPayments={setTrackingSheet}
                    onEdit={setEditingSheet}
                    onPublish={async (s) => {
                      const res = await publishDraftSheet(s.id);
                      showToast(
                        res.ok
                          ? s.visibility === 'public'
                            ? 'Fiche publique soumise pour validation Super Admin.'
                            : 'Fiche privée publiée.'
                          : (res.error ?? 'Erreur.')
                      );
                    }}
                    onClose={(s) =>
                      setConfirmDialog({
                        title: `Clôturer la fiche « ${s.title} » ?`,
                        description:
                          'Aucun nouveau paiement ne sera accepté après clôture.',
                        confirmLabel: 'Clôturer',
                        tone: 'warning',
                        onConfirm: async () => {
                          const res = await closeSheet(s.id);
                          showToast(
                            res.ok
                              ? 'Fiche clôturée.'
                              : (res.error ?? 'Erreur.')
                          );
                        },
                      })
                    }
                    onDelete={(s) =>
                      setConfirmDialog({
                        title: `Supprimer la fiche « ${s.title} » ?`,
                        description:
                          'Cette suppression est définitive (réservée aux fiches non actives sans collecte).',
                        confirmLabel: 'Supprimer',
                        tone: 'danger',
                        onConfirm: async () => {
                          const res = await deleteSheet(s.id);
                          showToast(
                            res.ok
                              ? `Fiche « ${s.title} » supprimée.`
                              : (res.error ?? 'Suppression impossible.')
                          );
                        },
                      })
                    }
                  />
                ))}
              </div>
            )}
          </section>

          {/* Tableau de suivi financier : Qui a payé / Qui doit payer */}
          <SurfaceCard tone="white" padding="md" className="space-y-3">
            <div>
              <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                Tableau de suivi financier des membres
              </h2>
              <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-0.5">
                Vue synthétique par membre actif : montants cotisés et fiches
                fixes encore à régler.
              </p>
            </div>

            {memberPaymentMatrix.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-3">
                Aucun membre actif pour le moment.
              </p>
            ) : (
              <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
                {memberPaymentMatrix.map((row) => (
                  <div
                    key={row.membership.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={row.user.name}
                        src={row.user.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                          {row.user.name}{' '}
                          {row.membership.role === 'group_admin' &&
                            '· Admin du groupe'}
                        </p>
                        <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums">
                          Cotisé : {formatMoney(row.paidUsd, 'USD')}
                          {row.paidCdf > 0
                            ? ` · ${formatMoney(row.paidCdf, 'CDF')}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {row.unpaidCount === 0 ? (
                        <StatusBadge
                          label="À jour"
                          tone="lime"
                          size="sm"
                          icon={<Check className="w-3.5 h-3.5" />}
                        />
                      ) : (
                        <StatusBadge
                          label={`${row.unpaidCount} fiche${row.unpaidCount > 1 ? 's' : ''} à payer`}
                          tone="danger"
                          size="sm"
                          icon={<Clock className="w-3.5 h-3.5" />}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}

      {/* TAB 2: MEMBRES & INVITATIONS */}
      {tab === 'members' && (
        <GroupMembersPanel
          group={group}
          users={state.users}
          memberships={groupMemberships}
          invitableUsers={invitableUsers}
          memberSearch={memberSearch}
          onSearchChange={setMemberSearch}
          onEditGroup={() => setEditingGroupOpen(true)}
          onCopyInviteLink={async (grp) => {
            let code = grp.inviteCode;
            if (!code) {
              const res = await ensureGroupInviteCode(grp.id, false);
              if (!res.ok || !res.data?.inviteCode) {
                showToast(
                  res.error ?? 'Impossible de générer le lien d’invitation.'
                );
                return false;
              }
              code = res.data.inviteCode;
            }
            const url = `${window.location.origin}${window.location.pathname}#/join/${code}`;
            try {
              await navigator.clipboard.writeText(url);
              showToast('Lien d’invitation copié !');
              return true;
            } catch {
              showToast(`Lien d’invitation : ${url}`);
              return true;
            }
          }}
          onRegenerateInviteLink={async (grp) => {
            const res = await ensureGroupInviteCode(grp.id, true);
            showToast(
              res.ok
                ? 'Nouveau lien d’invitation généré.'
                : (res.error ?? 'Impossible de régénérer le lien.')
            );
          }}
          onInvite={async (u) => {
            const res = await inviteMemberToGroup(group.id, u.id);
            showToast(
              res.ok
                ? `Invitation envoyée à ${u.name} (notification interactive créée).`
                : (res.error ?? 'Erreur.')
            );
          }}
          onRemoveMember={(membershipId, userName) =>
            setConfirmDialog({
              title: `Retirer ${userName} du groupe ?`,
              description: `${userName} sera immédiatement retiré de « ${group.name} » et n’aura plus accès aux fiches privées.`,
              confirmLabel: 'Retirer le membre',
              tone: 'danger',
              onConfirm: async () => {
                const res = await removeMemberFromGroup(membershipId);
                showToast(
                  res.ok
                    ? `${userName} retiré du groupe.`
                    : (res.error ?? 'Erreur.')
                );
              },
            })
          }
          onCancelInvite={(membershipId, userName) =>
            setConfirmDialog({
              title: `Annuler l’invitation de ${userName} ?`,
              description: `L’invitation en attente envoyée à ${userName} sera supprimée.`,
              confirmLabel: 'Annuler l’invitation',
              tone: 'warning',
              onConfirm: async () => {
                const res = await cancelInvitation(membershipId);
                showToast(
                  res.ok
                    ? `Invitation annulée pour ${userName}.`
                    : (res.error ?? 'Erreur.')
                );
              },
            })
          }
        />
      )}

      {/* TAB 3: DÉCAISSEMENTS DU GROUPE */}
      {tab === 'withdrawals' && (
        <div className="space-y-4">
          <SurfaceCard tone="white" padding="md">
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] mb-3">
              Soldes par fiche du groupe
            </h2>
            {groupSheets.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-3">
                Aucune fiche enregistrée dans ce groupe.
              </p>
            ) : (
              <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
                {groupSheets.map((s) => {
                  const w = state.wallets[s.id];
                  if (!w) return null;
                  const reserved = groupWithdrawals
                    .filter(
                      (x) =>
                        x.sheetId === s.id &&
                        (x.status === 'pending' || x.status === 'processing')
                    )
                    .reduce((a, b) => a + b.amount, 0);
                  const avail = Math.max(0, w.netBalance - reserved);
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

          <SurfaceCard tone="white" padding="md">
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] mb-1">
              Demandes de décaissement ({groupWithdrawals.length})
            </h2>
            <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-3">
              Vous pouvez annuler une demande tant qu’elle est au statut{' '}
              <strong>Demandée</strong>. Dès que le Super Administrateur passe
              en <strong>En traitement</strong>, l’annulation est verrouillée.
            </p>
            {groupWithdrawals.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-4">
                Aucune demande de retrait pour ce groupe.
              </p>
            ) : (
              <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
                {groupWithdrawals.map((w) => (
                  <WithdrawalRequestRow
                    key={w.id}
                    withdrawal={w}
                    groupName={group.name}
                    sheetTitle={
                      w.sheetId
                        ? state.sheets.find((s) => s.id === w.sheetId)?.title
                        : undefined
                    }
                    canCancel={w.requestedBy === currentUser.id}
                    cancelling={cancellingId === w.id}
                    onCancel={handleCancelWithdrawal}
                  />
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}

      {/* MODALS */}
      <EditGroupModal
        group={editingGroupOpen ? group : null}
        onClose={() => setEditingGroupOpen(false)}
        onSave={async (patch) => {
          const res = await updateGroup(group.id, patch);
          if (!res.ok || !res.data) {
            showToast(res.error ?? 'Impossible de modifier le groupe.');
            return;
          }
          setEditingGroupOpen(false);
          showToast(`Groupe « ${res.data.name} » mis à jour.`);
        }}
      />

      <CreateSheetModal
        open={showSheetModal}
        ownedGroups={managedGroups}
        defaultGroupId={group.id}
        onClose={() => setShowSheetModal(false)}
        onSubmit={async (data) => {
          const expiresAt =
            data.expiresDays > 0
              ? new Date(
                  Date.now() + data.expiresDays * 24 * 60 * 60 * 1000
                ).toISOString()
              : null;
          const res = await createSheet({
            title: data.title,
            description: data.description,
            visibility: data.visibility,
            groupId: data.groupId,
            currency: data.currency,
            amountType: data.amountType,
            fixedAmount: data.fixedAmount,
            targetAmount: data.targetAmount,
            isMandatory: data.isMandatory,
            expiresAt,
            asDraft: data.asDraft,
            imageUrl: data.imageUrl,
            imageFileId: data.imageFileId,
          });
          if (!res.ok || !res.data) {
            showToast(res.error ?? 'Création impossible.');
            return;
          }
          setShowSheetModal(false);
          showToast(
            res.data.status === 'pending_approval'
              ? `Fiche publique « ${res.data.title} » soumise pour validation Super Admin.`
              : res.data.status === 'draft'
                ? `Brouillon « ${res.data.title} » enregistré.`
                : `Fiche privée « ${res.data.title} » publiée dans « ${group.name} ».`
          );
        }}
      />

      <EditSheetModal
        sheet={editingSheet}
        onClose={() => setEditingSheet(null)}
        onSave={async (patch) => {
          if (!editingSheet) return;
          const res = await updateSheet(editingSheet.id, patch);
          if (!res.ok) {
            showToast(res.error ?? 'Erreur de modification.');
            return;
          }
          setEditingSheet(null);
          showToast(
            res.data?.resetToPending
              ? 'Fiche publique modifiée : repassée en attente de validation Super Admin.'
              : 'Fiche mise à jour.'
          );
        }}
      />

      <PaymentTrackingModal
        sheet={trackingSheet}
        activeMembers={activeMembers}
        users={state.users}
        contributions={state.contributions}
        onClose={() => setTrackingSheet(null)}
      />

      <RequestWithdrawalModal
        sheet={withdrawTarget?.sheet ?? null}
        availableBalance={withdrawTarget?.available ?? 0}
        defaultPhone={currentUser.phone}
        onClose={() => setWithdrawTarget(null)}
        onSubmit={async (amount, destinationPhone) => {
          if (!withdrawTarget) return;
          const res = await requestWithdrawal({
            groupId: group.id,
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
          setTab('withdrawals');
          showToast(
            'Demande de retrait envoyée au Super Administrateur (annulable tant qu’elle est en attente).'
          );
        }}
      />

      <SheetDetailModal
        sheet={detailSheet}
        groupName={group.name}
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
        showWalletBreakdown
        onClose={() => setDetailSheet(null)}
        footerActions={
          detailSheet ? (
            <div className="grid grid-cols-2 gap-2.5">
              <ActionButton
                variant="primary"
                size="md"
                onClick={() => {
                  const target = detailSheet;
                  setDetailSheet(null);
                  setTrackingSheet(target);
                }}
              >
                {detailSheet.visibility === 'public'
                  ? 'Suivi soutiens'
                  : 'Suivi paiements'}
              </ActionButton>
              <ActionButton
                variant="secondary"
                size="md"
                onClick={() => {
                  const target = detailSheet;
                  setDetailSheet(null);
                  setEditingSheet(target);
                }}
              >
                <Edit3 className="w-4 h-4" />
                <span>Modifier</span>
              </ActionButton>
            </div>
          ) : undefined
        }
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
