import React from 'react';
import { Group, GroupMember } from '../types/round';
import { formatShortDate } from '../utils/format';
import { ActionButton } from './ActionButton';

interface InvitationCardProps {
  invitation: GroupMember;
  group: Group;
  inviterName: string;
  mandatoryCount?: number;
  variant?: 'compact' | 'card';
  onAccept: () => void;
  onDecline: () => void;
}

export const InvitationCard: React.FC<InvitationCardProps> = ({
  invitation,
  group,
  inviterName,
  mandatoryCount = 0,
  variant = 'compact',
  onAccept,
  onDecline,
}) => {
  if (variant === 'compact') {
    return (
      <div className="rounded-[18px] sm:rounded-[22px] bg-[#f2f3f5] dark:bg-[#252529] p-3 sm:p-4 space-y-2.5 sm:space-y-3">
        <div>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
            Invité par {inviterName} · Consentement requis
          </p>
          <p className="text-[15px] font-bold text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            {group.name}
          </p>
          <p className="text-xs text-[#202020]/65 dark:text-[#f5f5f7]/65 mt-1 leading-relaxed">
            {group.description}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ActionButton variant="lime" size="md" onClick={onAccept}>
            Accepter
          </ActionButton>
          <ActionButton variant="white" size="md" onClick={onDecline}>
            Refuser
          </ActionButton>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#1c1c1f] rounded-[22px] sm:rounded-[28px] p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4">
      <div>
        <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
          Invité par {inviterName} · {formatShortDate(invitation.invitedAt)}
        </p>
        <h3 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#f5f5f7] mt-1">
          {group.name}
        </h3>
        <p className="text-sm text-[#202020]/60 dark:text-[#f5f5f7]/65 mt-1 sm:mt-1.5 leading-relaxed">
          {group.description}
        </p>
        {mandatoryCount > 0 && (
          <p className="text-xs font-semibold text-[#202020] dark:text-[#c9f158] mt-2.5 sm:mt-3">
            Ce groupe comporte {mandatoryCount} cotisation
            {mandatoryCount > 1 ? 's' : ''} obligatoire
            {mandatoryCount > 1 ? 's' : ''} en cours.
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        <ActionButton variant="lime" size="md" onClick={onAccept}>
          Accepter l’invitation
        </ActionButton>
        <ActionButton variant="secondary" size="md" onClick={onDecline}>
          Refuser
        </ActionButton>
      </div>
    </div>
  );
};
