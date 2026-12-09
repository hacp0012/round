import React from 'react';
import { Check, LogOut, Users } from 'lucide-react';
import { ContributionSheet, Group, User } from '../types/round';
import { daysRemaining, formatMoney } from '../utils/format';
import { ActionButton } from './ActionButton';
import { Avatar } from './Avatar';
import { BottomSheetModal } from './BottomSheetModal';
import { StatusBadge } from './StatusBadge';

interface GroupDetailModalProps {
  group: Group | null;
  sheets: ContributionSheet[];
  members: User[];
  isOwner: boolean;
  hasUserPaid: (sheetId: string) => boolean;
  onClose: () => void;
  onContribute: (sheet: ContributionSheet) => void;
  onLeaveGroup: (group: Group) => void;
}

export const GroupDetailModal: React.FC<GroupDetailModalProps> = ({
  group,
  sheets,
  members,
  isOwner,
  hasUserPaid,
  onClose,
  onContribute,
  onLeaveGroup,
}) => {
  const lastRef = React.useRef<{
    group: Group;
    sheets: ContributionSheet[];
    members: User[];
    isOwner: boolean;
  } | null>(null);
  if (group) {
    lastRef.current = { group, sheets, members, isOwner };
  }
  const current = group ? { group, sheets, members, isOwner } : lastRef.current;

  return (
    <BottomSheetModal
      open={Boolean(group)}
      onClose={onClose}
      title={current?.group.name ?? 'Groupe'}
      subtitle="Groupe privé"
      maxWidthClass="sm:max-w-[500px]"
    >
      {current && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            {current.group.logoUrl ? (
              <img
                src={current.group.logoUrl}
                alt={current.group.name}
                className="w-12 h-12 rounded-2xl object-cover shrink-0 bg-[#f2f3f5] dark:bg-[#252529]"
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center font-bold text-base ${
                  current.group.theme === 'dark'
                    ? 'bg-[#202020] text-[#c9f158]'
                    : 'bg-[#c9f158] text-[#202020]'
                }`}
              >
                {current.group.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <p className="text-sm text-[#202020]/65 dark:text-[#f5f5f7]/65 leading-relaxed">
              {current.group.description}
            </p>
          </div>

          {/* Liste des membres du groupe */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Membres actifs ({current.members.length})</span>
              </p>
            </div>
            {current.members.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-2">
                Aucun membre actif affiché.
              </p>
            ) : (
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] divide-y divide-white/60 dark:divide-white/[0.06] max-h-48 overflow-y-auto no-scrollbar">
                {current.members.map((member) => {
                  const isGroupOwner = member.id === current.group.ownerId;
                  return (
                    <div
                      key={member.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={member.name}
                          src={member.avatarUrl}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/50 tabular-nums truncate">
                            {member.phone || member.email}
                          </p>
                        </div>
                      </div>
                      {isGroupOwner && (
                        <StatusBadge
                          label="Responsable"
                          tone="lime"
                          size="sm"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7]">
              Fiches de cotisation du groupe ({current.sheets.length})
            </p>
            {current.sheets.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-3">
                Aucune fiche active actuellement dans ce groupe.
              </p>
            ) : (
              current.sheets.map((sheet) => {
                const paid = hasUserPaid(sheet.id);
                const dLeft = daysRemaining(sheet.expiresAt);
                return (
                  <div
                    key={sheet.id}
                    className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {sheet.imageUrl && (
                        <img
                          src={sheet.imageUrl}
                          alt={sheet.title}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 bg-white dark:bg-[#1c1c1f]"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
                          {sheet.isMandatory ? 'Obligatoire' : 'Facultative'}
                          {dLeft !== null ? ` · ${dLeft} j restants` : ''}
                        </p>
                        <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate mt-0.5">
                          {sheet.title}
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-[#202020]/70 dark:text-[#f5f5f7]/70 mt-0.5">
                          {sheet.amountType === 'fixed' && sheet.fixedAmount
                            ? formatMoney(sheet.fixedAmount, sheet.currency)
                            : `Montant libre (${sheet.currency})`}
                        </p>
                      </div>
                    </div>
                    {paid ? (
                      <StatusBadge
                        label="Payé"
                        tone="lime"
                        size="sm"
                        icon={<Check className="w-3.5 h-3.5" />}
                      />
                    ) : (
                      <ActionButton
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          onClose();
                          onContribute(sheet);
                        }}
                      >
                        Cotiser
                      </ActionButton>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {!current.isOwner && (
            <ActionButton
              variant="dangerSoft"
              size="lg"
              fullWidth
              onClick={() => onLeaveGroup(current.group)}
            >
              <LogOut className="w-4 h-4" />
              <span>Quitter ce groupe</span>
            </ActionButton>
          )}
        </div>
      )}
    </BottomSheetModal>
  );
};
