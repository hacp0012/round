import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, Users } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  CardsSkeletonGrid,
  EmptyStateCard,
  InvitationCard,
  RoundVisualCard,
  StatusBadge,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { isExpired } from '../../utils/format';

export const MemberGroupsPage: React.FC = () => {
  const {
    state,
    currentUser,
    isGroupAdminOf,
    isDomainLoading,
    refreshUsers,
    refreshDomainData,
    respondToInvitation,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Mes groupes · Espace Membre',
    description:
      'Consultez tous les groupes dans lesquels vous êtes membre et répondez à vos invitations en attente.',
    canonicalPath: '/member/groups',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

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

  const pendingInvitations = useMemo(
    () => myMemberships.filter((m) => m.status === 'invited'),
    [myMemberships]
  );

  const activeGroupIds = useMemo(
    () =>
      new Set(
        myMemberships.filter((m) => m.status === 'active').map((m) => m.groupId)
      ),
    [myMemberships]
  );

  const myGroups = useMemo(
    () => state.groups.filter((g) => activeGroupIds.has(g.id)),
    [state.groups, activeGroupIds]
  );

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          title="Connexion requise"
          description="Connectez-vous pour consulter vos groupes et invitations."
          actionLabel="Se connecter"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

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
        ? `Vous avez rejoint « ${groupName} » !`
        : `Invitation pour « ${groupName} » refusée.`
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Espace Membre · Adhésions volontaires
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Mes groupes
        </h1>
        <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
          Cliquez sur un groupe pour consulter ses membres, ses fiches de
          cotisation et votre suivi personnel.
        </p>
      </div>

      {pendingInvitations.length > 0 && (
        <section className="space-y-2.5 sm:space-y-3">
          <h2 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
            Invitations en attente de votre accord ({pendingInvitations.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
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
                  onAccept={() =>
                    void handleRespondInvite(inv.id, true, grp.name)
                  }
                  onDecline={() =>
                    void handleRespondInvite(inv.id, false, grp.name)
                  }
                />
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-2.5 sm:space-y-3">
        <h2 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
          Groupes actifs ({myGroups.length})
        </h2>

        {isDomainLoading && myGroups.length === 0 ? (
          <CardsSkeletonGrid count={2} />
        ) : myGroups.length === 0 ? (
          <EmptyStateCard
            icon={<Users className="w-8 h-8" />}
            title="Vous n’appartenez encore à aucun groupe"
            description="Les groupes auxquels vous acceptez d’adhérer apparaîtront ici."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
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
              const isAdminHere = isGroupAdminOf(group.id);

              return (
                <div key={group.id} className="space-y-2">
                  <RoundVisualCard
                    variant={group.theme ?? 'lime'}
                    logoUrl={group.logoUrl}
                    title={group.name}
                    subtitle={`${activeCount} membre${activeCount > 1 ? 's' : ''} actif${activeCount > 1 ? 's' : ''}`}
                    bottomMeta={`${activeSheets} fiche${activeSheets > 1 ? 's' : ''} active${activeSheets > 1 ? 's' : ''}`}
                    actionLabel="Entrer"
                    onAction={() => navigate(`/member/groups/${group.id}`)}
                  />
                  {isAdminHere && (
                    <div className="flex items-center justify-between px-2">
                      <StatusBadge
                        label="Vous administrez ce groupe"
                        tone="lime"
                        size="sm"
                      />
                      <ActionButton
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          navigate(`/group-admin/groups/${group.id}`)
                        }
                      >
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>Administrer</span>
                      </ActionButton>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
