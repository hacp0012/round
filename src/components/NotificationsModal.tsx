import React, { useState } from 'react';
import { Bell, Check, Users, X } from 'lucide-react';
import { useRound } from '../context/RoundContext';
import { formatShortDate } from '../utils/format';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';
import { EmptyStateCard } from './EmptyStateCard';

interface NotificationsModalProps {
  open: boolean;
  onClose: () => void;
  onGoToGroups: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  open,
  onClose,
  onGoToGroups,
}) => {
  const { state, currentUser, respondToInvitation } = useRound();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const pendingInvitations = currentUser
    ? state.groupMembers.filter(
        (m) => m.userId === currentUser.id && m.status === 'invited'
      )
    : [];

  const handleRespond = async (
    membershipId: string,
    accept: boolean,
    groupName: string
  ) => {
    if (busyId) return;
    setBusyId(membershipId);
    setMessage(null);
    const res = await respondToInvitation(membershipId, accept);
    setBusyId(null);
    if (!res.ok) {
      setMessage(res.error ?? 'Impossible de traiter cette invitation.');
      return;
    }
    setMessage(
      accept
        ? `Vous avez rejoint le groupe « ${groupName} ».`
        : `Invitation au groupe « ${groupName} » refusée.`
    );
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={() => {
        setMessage(null);
        onClose();
      }}
      title={`Notifications${pendingInvitations.length > 0 ? ` (${pendingInvitations.length})` : ''}`}
      maxWidthClass="sm:max-w-[460px]"
    >
      <div className="space-y-3.5">
        {message && (
          <p className="text-xs font-semibold text-[#202020] dark:text-[#c9f158] bg-[#c9f158]/35 dark:bg-[#c9f158]/15 rounded-[16px] px-3.5 py-2.5">
            {message}
          </p>
        )}

        {pendingInvitations.length === 0 ? (
          <EmptyStateCard
            icon={<Bell className="w-7 h-7" />}
            title="Aucune nouvelle notification"
            description="Vos invitations et demandes d’adhésion aux groupes apparaîtront ici en temps réel."
            actionLabel="Voir mes groupes"
            onAction={() => {
              onClose();
              onGoToGroups();
            }}
          />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
              Demandes d’adhésion aux groupes en attente de votre consentement :
            </p>

            {pendingInvitations.map((inv) => {
              const grp = state.groups.find((g) => g.id === inv.groupId);
              const inviter = state.users.find((u) => u.id === inv.invitedBy);
              const isBusy = busyId === inv.id;
              const groupName = grp?.name ?? 'Groupe Round';

              return (
                <div
                  key={inv.id}
                  className="rounded-[22px] bg-[#f2f3f5] dark:bg-[#252529] p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-2xl bg-[#c9f158] text-[#202020] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
                        Invitation · {groupName}
                      </p>
                      <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60 mt-0.5">
                        Envoyée par{' '}
                        <strong className="font-semibold text-[#202020] dark:text-[#f5f5f7]">
                          {inviter?.name ?? 'un Responsable'}
                        </strong>{' '}
                        le {formatShortDate(inv.invitedAt)}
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
                      disabled={isBusy}
                      onClick={() => void handleRespond(inv.id, true, groupName)}
                    >
                      <Check className="w-3.5 h-3.5 text-[#c9f158] dark:text-[#141416]" />
                      <span>{isBusy ? '...' : 'Accepter'}</span>
                    </ActionButton>
                    <ActionButton
                      variant="white"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleRespond(inv.id, false, groupName)}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Refuser</span>
                    </ActionButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheetModal>
  );
};
