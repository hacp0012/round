import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserCog,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  AssignGroupAdminModal,
  Avatar,
  ConfirmDialogState,
  ConfirmModal,
  CreateGroupModal,
  EmptyStateCard,
  IconButton,
  SearchInput,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Group } from '../../types/round';
import { formatShortDate } from '../../utils/format';

export const AdminGroupsPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    isDomainLoading,
    refreshUsers,
    refreshDomainData,
    createGroup,
    assignGroupAdmin,
    deleteGroup,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Groupes · Super Administration',
    description:
      'Créez des groupes, désignez ou réassignez leur administrateur principal et supprimez un groupe sur Round.',
    canonicalPath: '/admin/groups',
    noIndex: true,
  });

  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reassignTarget, setReassignTarget] = useState<Group | null>(null);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [isSuperAdmin, refreshUsers, refreshDomainData]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const eligibleManagers = useMemo(
    () => state.users.filter((u) => u.status === 'active'),
    [state.users]
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.groups;
    return state.groups.filter((grp) => {
      const owner = state.users.find((u) => u.id === grp.ownerId);
      return (
        grp.name.toLowerCase().includes(q) ||
        (owner?.name.toLowerCase().includes(q) ?? false) ||
        (owner?.email.toLowerCase().includes(q) ?? false) ||
        (owner?.phone.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.groups, state.users, search]);

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé au Super Administrateur"
          description="Seul le Super Administrateur peut créer un groupe, assigner son administrateur ou supprimer un groupe."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Gouvernance · Super Administration
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            Groupes
          </h1>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
            Créez un groupe, désignez ou changez son administrateur principal,
            ou supprimez un groupe. La configuration interne et les invitations
            relèvent exclusivement de l’administrateur du groupe.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <IconButton
            size="md"
            onClick={async () => {
              if (refreshing) return;
              setRefreshing(true);
              await Promise.all([refreshUsers(), refreshDomainData()]);
              setRefreshing(false);
            }}
            aria-label="Actualiser la liste des groupes"
            title="Actualiser"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing || isDomainLoading ? 'animate-spin' : ''}`}
            />
          </IconButton>

          <ActionButton
            variant="primary"
            size="md"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
            <span>Nouveau groupe</span>
          </ActionButton>
        </div>
      </div>

      <SurfaceCard tone="white" padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
              Liste des groupes ({filteredGroups.length})
            </h2>
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
              {state.groups.length} groupe{state.groups.length > 1 ? 's' : ''}{' '}
              enregistré{state.groups.length > 1 ? 's' : ''} sur la plateforme
            </p>
          </div>
          <div className="w-full sm:w-72">
            <SearchInput
              tone="canvas"
              value={search}
              onChange={setSearch}
              placeholder="Rechercher un groupe ou son admin..."
            />
          </div>
        </div>

        {filteredGroups.length === 0 ? (
          <EmptyStateCard
            tone="canvas"
            icon={<Layers className="w-7 h-7" />}
            title={
              state.groups.length === 0
                ? 'Aucun groupe enregistré'
                : 'Aucun groupe ne correspond à cette recherche'
            }
            description={
              state.groups.length === 0
                ? 'Créez un nouveau groupe et assignez un utilisateur inscrit comme administrateur principal.'
                : 'Essayez un autre nom de groupe ou d’utilisateur.'
            }
            actionLabel={
              state.groups.length === 0 ? 'Nouveau groupe' : undefined
            }
            onAction={
              state.groups.length === 0
                ? () => setShowCreateModal(true)
                : undefined
            }
          />
        ) : (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {filteredGroups.map((grp) => {
              const owner = state.users.find((u) => u.id === grp.ownerId);
              const activeMembersCount = state.groupMembers.filter(
                (m) => m.groupId === grp.id && m.status === 'active'
              ).length;

              return (
                <div
                  key={grp.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {grp.logoUrl ? (
                      <img
                        src={grp.logoUrl}
                        alt={grp.name}
                        className="w-11 h-11 rounded-2xl object-cover shrink-0 bg-[#f2f3f5] dark:bg-[#252529]"
                      />
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center text-sm font-bold ${
                          grp.theme === 'dark'
                            ? 'bg-[#202020] text-[#c9f158]'
                            : 'bg-[#c9f158] text-[#202020]'
                        }`}
                      >
                        {grp.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
                        {grp.name}
                      </p>
                      <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums">
                        {activeMembersCount} membre
                        {activeMembersCount > 1 ? 's' : ''} actif
                        {activeMembersCount > 1 ? 's' : ''} · Créé le{' '}
                        {formatShortDate(grp.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-14 sm:pl-0 flex-wrap">
                    <div className="flex items-center gap-2.5 min-w-0 bg-[#f2f3f5] dark:bg-[#252529] rounded-full pl-1.5 pr-3 py-1">
                      <Avatar
                        name={owner?.name ?? 'Admin du groupe'}
                        src={owner?.avatarUrl}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55 leading-none">
                          Admin du groupe
                        </p>
                        <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7] truncate max-w-[150px] mt-0.5">
                          {owner?.name ?? 'Non assigné'}
                        </p>
                      </div>
                    </div>

                    <IconButton
                      size="sm"
                      onClick={() => setReassignTarget(grp)}
                      aria-label={`Changer l'administrateur de ${grp.name}`}
                      title="Réassigner l’administrateur du groupe"
                    >
                      <UserCog className="w-4 h-4" />
                    </IconButton>

                    <IconButton
                      size="sm"
                      onClick={() =>
                        setConfirmDialog({
                          title: `Supprimer le groupe « ${grp.name} » ?`,
                          description:
                            'Cette action supprimera définitivement ce groupe et toutes ses adhésions. Les fiches actives et retraits en cours doivent d’abord être clôturés.',
                          confirmLabel: 'Supprimer le groupe',
                          tone: 'danger',
                          onConfirm: async () => {
                            const res = await deleteGroup(grp.id);
                            showToast(
                              res.ok
                                ? `Groupe « ${grp.name} » supprimé.`
                                : (res.error ??
                                    'Impossible de supprimer ce groupe.')
                            );
                          },
                        })
                      }
                      aria-label={`Supprimer le groupe ${grp.name}`}
                      title="Supprimer le groupe"
                      className="text-[#202020]/60 dark:text-[#f5f5f7]/60 hover:text-[#dc2626] dark:hover:text-red-400 hover:bg-[#fef2f2] dark:hover:bg-red-500/15"
                    >
                      <Trash2 className="w-4 h-4" />
                    </IconButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      <CreateGroupModal
        open={showCreateModal}
        eligibleManagers={eligibleManagers}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async (data) => {
          const res = await createGroup(data);
          if (!res.ok || !res.data) {
            showToast(res.error ?? 'Impossible de créer le groupe.');
            return;
          }
          const ownerUser = state.users.find(
            (u) => u.id === res.data!.group.ownerId
          );
          setShowCreateModal(false);
          showToast(
            `Groupe « ${res.data.group.name} » créé et assigné à ${ownerUser?.name ?? 'son administrateur'}.`
          );
        }}
      />

      <AssignGroupAdminModal
        group={reassignTarget}
        eligibleManagers={eligibleManagers}
        onClose={() => setReassignTarget(null)}
        onAssign={async (ownerId) => {
          if (!reassignTarget) return;
          const res = await assignGroupAdmin(reassignTarget.id, ownerId);
          if (!res.ok) {
            showToast(res.error ?? 'Réassignation impossible.');
            return;
          }
          const nextOwner = state.users.find((u) => u.id === ownerId);
          setReassignTarget(null);
          showToast(
            `${nextOwner?.name ?? 'Le membre sélectionné'} est désormais l’administrateur principal de « ${reassignTarget.name} ».`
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
