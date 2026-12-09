import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Clock,
  LogOut,
  Users,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import {
  ActionButton,
  Avatar,
  ConfirmDialogState,
  ConfirmModal,
  EmptyStateCard,
  KpiCard,
  SheetDetailModal,
  StatusBadge,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet } from '../../types/round';
import { daysRemaining, formatMoney, isExpired } from '../../utils/format';

interface MemberGroupDetailPageProps {
  onContribute: (sheet: ContributionSheet) => void;
}

export const MemberGroupDetailPage: React.FC<MemberGroupDetailPageProps> = ({
  onContribute,
}) => {
  const { groupId = '' } = useParams<{ groupId: string }>();
  const {
    state,
    currentUser,
    isGroupAdminOf,
    refreshUsers,
    refreshDomainData,
    leaveGroup,
  } = useRound();
  const navigate = useNavigate();

  const group = state.groups.find((g) => g.id === groupId) ?? null;

  usePageSeo({
    title: group ? `${group.name} · Mes groupes` : 'Détail du groupe',
    description:
      'Consultez les membres, les fiches de cotisation et votre bilan personnel dans ce groupe Round.',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, groupId, refreshUsers, refreshDomainData]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<ContributionSheet | null>(
    null
  );
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const myMembership = useMemo(
    () =>
      currentUser
        ? state.groupMembers.find(
            (m) =>
              m.groupId === groupId &&
              m.userId === currentUser.id &&
              m.status === 'active'
          )
        : undefined,
    [state.groupMembers, groupId, currentUser]
  );

  const activeMembers = useMemo(
    () =>
      state.groupMembers
        .filter((m) => m.groupId === groupId && m.status === 'active')
        .map((m) => ({
          membership: m,
          user: state.users.find((u) => u.id === m.userId),
        }))
        .filter(
          (item): item is { membership: typeof item.membership; user: NonNullable<typeof item.user> } =>
            Boolean(item.user)
        ),
    [state.groupMembers, state.users, groupId]
  );

  const groupSheets = useMemo(
    () =>
      state.sheets.filter(
        (s) => s.groupId === groupId && s.status === 'active'
      ),
    [state.sheets, groupId]
  );

  const myContribsInGroup = useMemo(() => {
    if (!currentUser) return [];
    const sheetIds = new Set(
      state.sheets.filter((s) => s.groupId === groupId).map((s) => s.id)
    );
    return state.contributions.filter(
      (c) =>
        c.userId === currentUser.id &&
        sheetIds.has(c.sheetId) &&
        c.paymentStatus === 'completed'
    );
  }, [state.sheets, state.contributions, currentUser, groupId]);

  const paidBySheetId = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of myContribsInGroup) {
      map.set(c.sheetId, (map.get(c.sheetId) ?? 0) + c.amount);
    }
    return map;
  }, [myContribsInGroup]);

  // Ce que j'ai cotisé vs Ce qu'il me reste à cotiser (USD et CDF séparés)
  const myPaidUsd = myContribsInGroup
    .filter((c) => c.currency === 'USD')
    .reduce((acc, c) => acc + c.amount, 0);
  const myPaidCdf = myContribsInGroup
    .filter((c) => c.currency === 'CDF')
    .reduce((acc, c) => acc + c.amount, 0);

  const remainingUsd = useMemo(
    () =>
      groupSheets
        .filter(
          (s) =>
            s.currency === 'USD' &&
            !isExpired(s.expiresAt) &&
            s.amountType === 'fixed' &&
            Boolean(s.fixedAmount)
        )
        .reduce((acc, s) => {
          const paid = paidBySheetId.get(s.id) ?? 0;
          return acc + Math.max(0, (s.fixedAmount ?? 0) - paid);
        }, 0),
    [groupSheets, paidBySheetId]
  );

  const remainingCdf = useMemo(
    () =>
      groupSheets
        .filter(
          (s) =>
            s.currency === 'CDF' &&
            !isExpired(s.expiresAt) &&
            s.amountType === 'fixed' &&
            Boolean(s.fixedAmount)
        )
        .reduce((acc, s) => {
          const paid = paidBySheetId.get(s.id) ?? 0;
          return acc + Math.max(0, (s.fixedAmount ?? 0) - paid);
        }, 0),
    [groupSheets, paidBySheetId]
  );

  const unpaidSheetsCount = useMemo(
    () =>
      groupSheets.filter(
        (s) => !isExpired(s.expiresAt) && (paidBySheetId.get(s.id) ?? 0) <= 0
      ).length,
    [groupSheets, paidBySheetId]
  );

  if (!currentUser || !group || !myMembership) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<Users className="w-8 h-8" />}
          title="Accès au groupe indisponible"
          description="Vous devez être membre actif (avoir accepté votre invitation) pour voir les membres et les fiches de ce groupe."
          actionLabel="Retour à mes groupes"
          onAction={() => navigate('/member/groups')}
        />
      </div>
    );
  }

  const isAdminHere = isGroupAdminOf(group.id);
  const groupAdminUser = state.users.find((u) => u.id === group.ownerId);

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/member/groups')}
            aria-label="Retour à mes groupes"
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
                Administré par {groupAdminUser?.name ?? 'Admin du groupe'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] truncate">
                {group.name}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isAdminHere ? (
            <ActionButton
              variant="primary"
              size="md"
              onClick={() => navigate(`/group-admin/groups/${group.id}`)}
            >
              <Briefcase className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
              <span>Administrer ce groupe</span>
            </ActionButton>
          ) : (
            <ActionButton
              variant="dangerSoft"
              size="md"
              onClick={() =>
                setConfirmDialog({
                  title: `Quitter le groupe « ${group.name} » ?`,
                  description:
                    'Vous ne verrez plus les fiches privées de ce groupe. Cette action est bloquée si une cotisation obligatoire reste impayée.',
                  confirmLabel: 'Quitter le groupe',
                  tone: 'danger',
                  onConfirm: async () => {
                    const res = await leaveGroup(group.id);
                    if (!res.ok) {
                      showToast(res.error ?? 'Action refusée.');
                      return;
                    }
                    navigate('/member/groups', { replace: true });
                  },
                })
              }
            >
              <LogOut className="w-4 h-4" />
              <span>Quitter le groupe</span>
            </ActionButton>
          )}
        </div>
      </div>

      {group.description && (
        <SurfaceCard tone="white" padding="md">
          <p className="text-sm text-[#202020]/70 dark:text-[#f5f5f7]/70 leading-relaxed">
            {group.description}
          </p>
        </SurfaceCard>
      )}

      {/* Bilan personnel du membre : Ce que j'ai cotisé vs Ce qu'il me reste à cotiser */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <KpiCard
          tone="lime"
          label="Ce que j’ai cotisé dans ce groupe"
          value={`${formatMoney(myPaidUsd, 'USD')}${myPaidCdf > 0 ? ` · ${formatMoney(myPaidCdf, 'CDF')}` : ''}`}
          helper={`${myContribsInGroup.length} paiement${myContribsInGroup.length > 1 ? 's' : ''} confirmé${myContribsInGroup.length > 1 ? 's' : ''}`}
        />
        <KpiCard
          tone="dark"
          label="Ce qu’il me reste à cotiser"
          value={`${formatMoney(remainingUsd, 'USD')}${remainingCdf > 0 ? ` · ${formatMoney(remainingCdf, 'CDF')}` : ''}`}
          helper={
            unpaidSheetsCount > 0
              ? `${unpaidSheetsCount} fiche${unpaidSheetsCount > 1 ? 's' : ''} encore à régler`
              : 'Vous êtes à jour sur ce groupe'
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Fiches de cotisation du groupe */}
        <div className="lg:col-span-7">
          <SurfaceCard tone="white" padding="md" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                Fiches de cotisation ({groupSheets.length})
              </h2>
            </div>

            {groupSheets.length === 0 ? (
              <EmptyStateCard
                tone="canvas"
                title="Aucune fiche active dans ce groupe"
                description="Les fiches privées ou publiques publiées pour ce groupe apparaîtront ici."
              />
            ) : (
              <div className="space-y-2.5">
                {groupSheets.map((sheet) => {
                  const paidAmt = paidBySheetId.get(sheet.id) ?? 0;
                  const expired = isExpired(sheet.expiresAt);
                  const dLeft = daysRemaining(sheet.expiresAt);
                  const isPaidFull =
                    sheet.amountType === 'fixed' && sheet.fixedAmount
                      ? paidAmt >= sheet.fixedAmount
                      : paidAmt > 0;

                  return (
                    <div
                      key={sheet.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedSheet(sheet)}
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedSheet(sheet);
                        }
                      }}
                      className="rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all hover:ring-1 hover:ring-[#202020]/10 dark:hover:ring-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {sheet.imageUrl && (
                          <img
                            src={sheet.imageUrl}
                            alt={sheet.title}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 bg-white dark:bg-[#1c1c1f]"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <StatusBadge
                              label={
                                sheet.visibility === 'public'
                                  ? 'Publique'
                                  : sheet.isMandatory
                                    ? 'Obligatoire'
                                    : 'Facultative'
                              }
                              tone={
                                sheet.visibility === 'public'
                                  ? 'lime'
                                  : sheet.isMandatory
                                    ? 'warning'
                                    : 'neutral'
                              }
                              size="sm"
                            />
                            {dLeft !== null && !expired && (
                              <span className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/50">
                                {dLeft} j restants
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] mt-1">
                            {sheet.title}
                          </p>
                          <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60 mt-0.5 line-clamp-2">
                            {sheet.description}
                          </p>
                          <p className="text-xs font-semibold tabular-nums text-[#202020]/75 dark:text-[#f5f5f7]/75 mt-1">
                            {sheet.amountType === 'fixed' && sheet.fixedAmount
                              ? `Montant : ${formatMoney(sheet.fixedAmount, sheet.currency)}`
                              : `Montant libre (${sheet.currency})`}
                            {paidAmt > 0 &&
                              ` · Déjà cotisé : ${formatMoney(paidAmt, sheet.currency)}`}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {expired ? (
                          <StatusBadge
                            label="Expirée"
                            tone="neutral"
                            size="sm"
                            icon={<Clock className="w-3.5 h-3.5" />}
                          />
                        ) : isPaidFull ? (
                          <StatusBadge
                            label="Cotisé"
                            tone="lime"
                            size="sm"
                            icon={<Check className="w-3.5 h-3.5" />}
                          />
                        ) : (
                          <ActionButton
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onContribute(sheet);
                            }}
                          >
                            Cotiser
                          </ActionButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SurfaceCard>
        </div>

        {/* Membres du groupe */}
        <div className="lg:col-span-5">
          <SurfaceCard tone="white" padding="md" className="space-y-3">
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>Membres du groupe ({activeMembers.length})</span>
            </h2>
            <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
              {activeMembers.map(({ membership, user }) => (
                <div
                  key={membership.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                        {user.name}{' '}
                        {user.id === currentUser.id && (
                          <span className="text-xs font-normal text-[#202020]/50 dark:text-[#f5f5f7]/50">
                            (Vous)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums truncate">
                        {user.phone || user.email}
                      </p>
                    </div>
                  </div>
                  {membership.role === 'group_admin' && (
                    <StatusBadge label="Admin du groupe" tone="lime" size="sm" />
                  )}
                </div>
              ))}
            </div>
          </SurfaceCard>
        </div>
      </div>

      <SheetDetailModal
        sheet={selectedSheet}
        groupName={group.name}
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
        memberPaidAmount={
          selectedSheet ? (paidBySheetId.get(selectedSheet.id) ?? 0) : 0
        }
        isPaidFull={
          selectedSheet
            ? selectedSheet.amountType === 'fixed' && selectedSheet.fixedAmount
              ? (paidBySheetId.get(selectedSheet.id) ?? 0) >=
                selectedSheet.fixedAmount
              : (paidBySheetId.get(selectedSheet.id) ?? 0) > 0
            : false
        }
        onClose={() => setSelectedSheet(null)}
        onContribute={onContribute}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
