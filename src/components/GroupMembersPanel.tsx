import React, { useState } from 'react';
import { Check, Copy, Edit3, Link2, RefreshCw, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { Group, GroupMember, User } from '../types/round';
import { formatShortDate } from '../utils/format';
import { Avatar } from './Avatar';
import { ActionButton, IconButton } from './ActionButton';
import { SearchInput } from './SearchInput';
import { SurfaceCard } from './SurfaceCard';

interface GroupMembersPanelProps {
  group: Group;
  users: User[];
  memberships: GroupMember[];
  invitableUsers: User[];
  memberSearch: string;
  onSearchChange: (q: string) => void;
  onEditGroup: (group: Group) => void;
  onDeleteGroup?: (group: Group) => void;
  onCopyInviteLink: (group: Group) => Promise<boolean>;
  onRegenerateInviteLink: (group: Group) => Promise<void>;
  onInvite: (user: User) => void;
  onRemoveMember: (membershipId: string, userName: string) => void;
  onCancelInvite: (membershipId: string, userName: string) => void;
}

export const GroupMembersPanel: React.FC<GroupMembersPanelProps> = ({
  group,
  users,
  memberships,
  invitableUsers,
  memberSearch,
  onSearchChange,
  onEditGroup,
  onDeleteGroup,
  onCopyInviteLink,
  onRegenerateInviteLink,
  onInvite,
  onRemoveMember,
  onCancelInvite,
}) => {
  const [copied, setCopied] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);

  const shareUrl = group.inviteCode
    ? `${typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : ''}#/join/${group.inviteCode}`
    : '';

  const handleCopy = async () => {
    if (linkBusy) return;
    setLinkBusy(true);
    const ok = await onCopyInviteLink(group);
    setLinkBusy(false);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleRegenerate = async () => {
    if (linkBusy) return;
    setLinkBusy(true);
    await onRegenerateInviteLink(group);
    setLinkBusy(false);
  };
  const activeMembers = memberships.filter((m) => m.status === 'active');
  const pendingInvites = memberships.filter((m) => m.status === 'invited');
  const declinedOrLeft = memberships.filter(
    (m) => m.status === 'declined' || m.status === 'left'
  );

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <SurfaceCard tone="white" padding="md" className="space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
          <div>
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
              Inviter un membre dans « {group.name} »
            </h2>
            <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-0.5">
              Le membre recevra une notification d’invitation à accepter avant
              d’être soumis aux fiches obligatoires.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={() => onEditGroup(group)}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Modifier</span>
            </ActionButton>
            {onDeleteGroup && (
              <IconButton
                size="sm"
                onClick={() => onDeleteGroup(group)}
                aria-label={`Supprimer le groupe ${group.name}`}
                title="Supprimer le groupe"
                className="text-[#202020]/60 dark:text-[#f5f5f7]/60 hover:text-[#dc2626] dark:hover:text-red-400"
              >
                <Trash2 className="w-4 h-4" />
              </IconButton>
            )}
          </div>
        </div>

        <SearchInput
          tone="canvas"
          value={memberSearch}
          onChange={onSearchChange}
          placeholder="Rechercher un membre inscrit par nom, e-mail ou téléphone..."
        />

        {/* Lien d'invitation partageable */}
        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              <span>Lien d’invitation partageable</span>
            </p>
            <button
              type="button"
              disabled={linkBusy}
              onClick={() => void handleRegenerate()}
              title="Générer un nouveau lien (invalide l'ancien)"
              className="text-[11px] font-semibold text-[#202020]/55 hover:text-[#202020] dark:text-[#f5f5f7]/55 dark:hover:text-[#f5f5f7] inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${linkBusy ? 'animate-spin' : ''}`} />
              <span>Nouveau lien</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 rounded-[12px] bg-white dark:bg-[#1c1c1f] px-3 py-2 text-xs font-mono text-[#202020]/75 dark:text-[#f5f5f7]/75 truncate">
              {shareUrl || 'Cliquez sur Copier pour générer le lien d’invitation'}
            </div>
            <ActionButton
              variant="primary"
              size="sm"
              loading={linkBusy}
              onClick={() => void handleCopy()}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#c9f158] dark:text-[#141416]" />
                  <span>Copié !</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copier le lien</span>
                </>
              )}
            </ActionButton>
          </div>
        </div>

        {invitableUsers.length === 0 ? (
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-2">
            Tous les membres inscrits correspondant à cette recherche sont déjà
            actifs ou invités dans ce groupe.
          </p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto overscroll-contain no-scrollbar">
            {invitableUsers.map((u) => (
              <div
                key={u.id}
                className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={u.name} src={u.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                      {u.name}
                    </p>
                    <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 truncate tabular-nums">
                      {u.phone}
                    </p>
                  </div>
                </div>
                <ActionButton
                  variant="primary"
                  size="sm"
                  onClick={() => onInvite(u)}
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#c9f158] dark:text-[#141416]" />
                  <span>Inviter</span>
                </ActionButton>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      <SurfaceCard tone="white" padding="md" className="space-y-3.5 sm:space-y-5">
        <div>
          <h3 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] mb-2.5 sm:mb-3">
            Membres actifs ({activeMembers.length})
          </h3>
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {activeMembers.map((m) => {
              const u = users.find((x) => x.id === m.userId);
              if (!u) return null;
              const isOwner = u.id === group.ownerId;
              return (
                <div
                  key={m.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={u.name} src={u.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                        {u.name} {isOwner && '· Responsable'}
                      </p>
                      <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums">
                        {u.phone}
                      </p>
                    </div>
                  </div>
                  {!isOwner && (
                    <IconButton
                      size="sm"
                      onClick={() => onRemoveMember(m.id, u.name)}
                      aria-label={`Retirer ${u.name}`}
                      className="text-[#202020]/60 dark:text-[#f5f5f7]/60 hover:text-[#dc2626] dark:hover:text-red-400"
                    >
                      <UserMinus className="w-4 h-4" />
                    </IconButton>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-[#f2f3f5] dark:border-white/[0.06]">
          <h3 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] mb-3">
            Invitations en attente ({pendingInvites.length})
          </h3>
          {pendingInvites.length === 0 ? (
            <p className="text-xs text-[#202020]/45 dark:text-[#f5f5f7]/45">
              Aucune invitation en attente.
            </p>
          ) : (
            <div className="space-y-2">
              {pendingInvites.map((m) => {
                const u = users.find((x) => x.id === m.userId);
                if (!u) return null;
                return (
                  <div
                    key={m.id}
                    className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={u.name} src={u.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                          {u.name}
                        </p>
                        <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
                          Invité le {formatShortDate(m.invitedAt)}
                        </p>
                      </div>
                    </div>
                    <ActionButton
                      variant="white"
                      size="sm"
                      onClick={() => onCancelInvite(m.id, u.name)}
                      className="text-[#dc2626] dark:text-red-400"
                    >
                      Annuler
                    </ActionButton>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {declinedOrLeft.length > 0 && (
          <div className="pt-2 border-t border-[#f2f3f5] dark:border-white/[0.06]">
            <h3 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] mb-3">
              Refusées / Sortis ({declinedOrLeft.length})
            </h3>
            <div className="space-y-2">
              {declinedOrLeft.map((m) => {
                const u = users.find((x) => x.id === m.userId);
                if (!u) return null;
                return (
                  <div
                    key={m.id}
                    className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                        {u.name}
                      </p>
                      <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
                        {m.status === 'declined'
                          ? 'Invitation refusée'
                          : 'A quitté / retiré'}
                      </p>
                    </div>
                    <ActionButton
                      variant="white"
                      size="sm"
                      onClick={() => onInvite(u)}
                    >
                      Réinviter
                    </ActionButton>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
};
