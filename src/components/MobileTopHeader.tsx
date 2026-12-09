import React from 'react';
import { Bell } from 'lucide-react';
import { User } from '../types/round';
import { PWAInstallButton } from './PWAInstallButton';

interface MobileTopHeaderProps {
  currentUser: User | null;
  isSuperAdmin: boolean;
  pathname: string;
  unreadNotificationsCount: number;
  pendingModerationCount: number;
  onNavigate: (to: string) => void;
}

export const MobileTopHeader: React.FC<MobileTopHeaderProps> = ({
  currentUser,
  isSuperAdmin,
  pathname,
  unreadNotificationsCount,
  pendingModerationCount,
  onNavigate,
}) => {
  const isAdmin = pathname.startsWith('/admin');

  return (
    <header className="w-full px-3 pt-safe pb-2 flex items-center justify-between gap-2 bg-[#f2f3f5]/80 dark:bg-[#111113]/85 backdrop-blur-md transition-colors duration-200">
      <button
        type="button"
        onClick={() => onNavigate(currentUser ? '/member' : '/public')}
        className="flex items-center gap-2"
      >
        <span className="w-8 h-8 rounded-xl bg-[#202020] dark:bg-[#c9f158] text-[#c9f158] dark:text-[#141416] font-bold text-base flex items-center justify-center">
          R.
        </span>
        <span className="text-base font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
          Round
        </span>
      </button>

      <div className="flex items-center gap-1.5">
        <PWAInstallButton compact />

        {isSuperAdmin && !isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="h-9 px-3 rounded-full bg-white dark:bg-[#1c1c1f] text-[11px] font-bold text-[#202020] dark:text-[#f5f5f7]"
          >
            Admin
            {pendingModerationCount > 0 ? ` (${pendingModerationCount})` : ''}
          </button>
        )}

        {currentUser ? (
          <button
            type="button"
            onClick={() => onNavigate('/member/notifications')}
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-full bg-white dark:bg-[#1c1c1f] flex items-center justify-center text-[#202020] dark:text-[#f5f5f7]"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#c9f158] text-[#202020] text-[10px] font-bold flex items-center justify-center ring-2 ring-[#f2f3f5] dark:ring-[#111113]">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="h-9 px-3.5 rounded-full bg-white dark:bg-[#1c1c1f] text-[11px] font-semibold text-[#202020] dark:text-[#f5f5f7]"
          >
            Connexion
          </button>
        )}
      </div>
    </header>
  );
};
