import React from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { User, UserRole } from '../types/round';
import { Avatar } from './Avatar';
import { Dropdown, DropdownOption } from './Dropdown';
import { StatusBadge } from './StatusBadge';

const ROLE_OPTIONS: DropdownOption<UserRole>[] = [
  { value: 'member', label: 'Membre' },
  { value: 'super_admin', label: 'Super Admin' },
];

interface AdminUserRowProps {
  user: User;
  isSelf: boolean;
  managedGroupsCount?: number;
  onRoleChange: (role: UserRole) => void;
  onToggleStatus: () => void;
  onResetPassword?: () => void;
  onEditEmail?: () => void;
}

export const AdminUserRow: React.FC<AdminUserRowProps> = ({
  user,
  isSelf,
  managedGroupsCount = 0,
  onRoleChange,
  onToggleStatus,
  onResetPassword,
  onEditEmail,
}) => {
  return (
    <div className="py-3 sm:py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Avatar name={user.name} src={user.avatarUrl} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7] truncate">
              {user.name} {isSelf && '(Vous)'}
            </p>
            {managedGroupsCount > 0 && (
              <StatusBadge
                label={`Admin · ${managedGroupsCount} gr.`}
                tone="lime"
                size="sm"
              />
            )}
          </div>
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 truncate">
            {user.email} · {user.phone}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap sm:justify-end">
        <Dropdown<UserRole>
          disabled={isSelf}
          value={user.role}
          options={ROLE_OPTIONS}
          onChange={onRoleChange}
          ariaLabel={`Rôle global de ${user.name}`}
          size="sm"
          align="right"
        />

        {onEditEmail && (
          <button
            type="button"
            onClick={onEditEmail}
            title="Définir ou modifier l’adresse e-mail"
            className="h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] text-[#202020] dark:text-[#f5f5f7] transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>E-mail</span>
          </button>
        )}

        {!isSelf && onResetPassword && (
          <button
            type="button"
            onClick={onResetPassword}
            title="Réinitialiser le mot de passe"
            className="h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] text-[#202020] dark:text-[#f5f5f7] transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>MDP</span>
          </button>
        )}

        {!isSelf && (
          <button
            type="button"
            onClick={onToggleStatus}
            className={`h-9 px-3.5 rounded-full text-xs font-semibold ${
              user.status === 'active'
                ? 'bg-[#c9f158] text-[#202020]'
                : 'bg-[#fef2f2] text-[#dc2626] dark:bg-red-500/15 dark:text-red-400'
            }`}
          >
            {user.status === 'active' ? 'Actif' : 'Suspendu'}
          </button>
        )}
      </div>
    </div>
  );
};
