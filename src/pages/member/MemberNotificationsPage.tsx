import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Briefcase,
  Check,
  CheckCheck,
  FileCheck2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  EmptyStateCard,
  StatusBadge,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { formatShortDate } from '../../utils/format';

export const MemberNotificationsPage: React.FC = () => {
  const {
    state,
    currentUser,
    refreshUsers,
    refreshDomainData,
    respondToInvitation,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Notifications · Espace Membre',
    description:
      'Invitations aux groupes en attente de consentement, alertes de fiches et suivi de vos décaissements sur Round.',
    canonicalPath: '/member/notifications',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const pendingInvitations = useMemo(
    () =>
      currentUser
        ? state.groupMembers.filter(
            (m) => m.userId === currentUser.id && m.status === 'invited'
          )
        : [],
    [state.groupMembers, currentUser]
  );

  const myNotifications = useMemo(
    () =>
      currentUser
        ? state.notifications.filter((n) => n.userId === currentUser.id)
        : [],
    [state.notifications, currentUser]
  );

  const unreadCount = myNotifications.filter((n) => !n.readAt).length;

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          title="Connexion requise"
          description="Connectez-vous pour consulter vos notifications."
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
    if (busyId) return;
    setBusyId(membershipId);
    const res = await respondToInvitation(membershipId, accept);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error ?? 'Impossible de traiter cette invitation.');
      return;
    }
    showToast(
      accept
        ? `Vous avez rejoint le groupe « ${groupName} » !`
        : `Invitation pour « ${groupName} » refusée.`
    );
  };

  const renderIcon = (type: string) => {
    switch (type) {
      case 'group_admin_assigned':
        return <Briefcase className="w-4 h-4" />;
      case 'sheet_approved':
      case 'sheet_rejected':
        return <FileCheck2 className="w-4 h-4" />;
      case 'withdrawal_update':
        return <Wallet className="w-4 h-4" />;
      default:
        return <Users className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8 max-w-3xl">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Espace Membre · Temps réel
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            Notifications
          </h1>
        </div>

        {unreadCount > 0 && (
          <ActionButton
            variant="white"
            size="sm"
            loading={markingAll}
            onClick={async () => {
              setMarkingAll(true);
              await markAllNotificationsRead();
              setMarkingAll(false);
              showToast('Toutes les notifications sont marquées comme lues.');
            }}
          >
            <CheckCheck className="w-4 h-4" />
            <span>Tout marquer comme lu</span>
          </ActionButton>
        )}
      </div>

      {/* Invitations interactives en attente de consentement */}
      {pendingInvitations.length > 0 && (
        <SurfaceCard tone="white" padding="md" className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
              Invitations aux groupes ({pendingInvitations.length})
            </h2>
            <StatusBadge label="Action requise" tone="lime" size="sm" />
          </div>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
            Tant que vous n’avez pas accepté, aucune cotisation obligatoire ne
            vous est imputée.
          </p>

          <div className="space-y-3">
            {pendingInvitations.map((inv) => {
              const grp = state.groups.find((g) => g.id === inv.groupId);
              const inviter = state.users.find((u) => u.id === inv.invitedBy);
              const groupName = grp?.name ?? 'Groupe Round';
              const isBusy = busyId === inv.id;

              return (
                <div
                  key={inv.id}
                  className="rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-2xl bg-[#c9f158] text-[#202020] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                        Invitation · {groupName}
                      </p>
                      <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60 mt-0.5">
                        Vous avez été invité à rejoindre « {groupName} » par{' '}
                        <strong className="text-[#202020] dark:text-[#f5f5f7]">
                          {inviter?.name ?? 'l’administrateur du groupe'}
                        </strong>{' '}
                        le {formatShortDate(inv.invitedAt)}.
                      </p>
                      {grp?.description && (
                        <p className="text-xs text-[#202020]/65 dark:text-[#f5f5f7]/65 mt-1.5 leading-relaxed">
                          {grp.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <ActionButton
                      variant="primary"
                      size="sm"
                      loading={isBusy}
                      onClick={() =>
                        void handleRespondInvite(inv.id, true, groupName)
                      }
                    >
                      <Check className="w-3.5 h-3.5 text-[#c9f158] dark:text-[#141416]" />
                      <span>Accepter</span>
                    </ActionButton>
                    <ActionButton
                      variant="white"
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        void handleRespondInvite(inv.id, false, groupName)
                      }
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Refuser</span>
                    </ActionButton>
                  </div>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      )}

      {/* Flux de notifications persistées */}
      <SurfaceCard tone="white" padding="md" className="space-y-3">
        <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
          Activité & Alertes ({myNotifications.length})
        </h2>

        {myNotifications.length === 0 && pendingInvitations.length === 0 ? (
          <EmptyStateCard
            tone="canvas"
            icon={<Bell className="w-7 h-7" />}
            title="Aucune notification pour le moment"
            description="Vos invitations, attributions de groupe et mises à jour de fiches ou décaissements apparaîtront ici."
            actionLabel="Voir mes groupes"
            onAction={() => navigate('/member/groups')}
          />
        ) : myNotifications.length === 0 ? (
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-3">
            Aucune autre alerte enregistrée.
          </p>
        ) : (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {myNotifications.map((notif) => {
              const isUnread = !notif.readAt;
              return (
                <div
                  key={notif.id}
                  className={`py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-3 ${
                    isUnread ? '' : 'opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isUnread
                          ? 'bg-[#c9f158] text-[#202020]'
                          : 'bg-[#f2f3f5] dark:bg-[#252529] text-[#202020]/60 dark:text-[#f5f5f7]/60'
                      }`}
                    >
                      {renderIcon(notif.type)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                          {notif.title}
                        </p>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-[#c9f158] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#202020]/65 dark:text-[#f5f5f7]/65 mt-0.5 leading-relaxed">
                        {notif.message}
                      </p>
                      <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/45 mt-1">
                        {formatShortDate(notif.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {notif.type === 'group_admin_assigned' && notif.groupId && (
                      <ActionButton
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (isUnread) void markNotificationRead(notif.id);
                          navigate(`/group-admin/groups/${notif.groupId}`);
                        }}
                      >
                        Ouvrir
                      </ActionButton>
                    )}
                    {isUnread && (
                      <button
                        type="button"
                        onClick={() => void markNotificationRead(notif.id)}
                        className="text-[11px] font-semibold text-[#202020]/55 hover:text-[#202020] dark:text-[#f5f5f7]/55 dark:hover:text-[#f5f5f7] px-2 py-1"
                      >
                        Lu
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
};
