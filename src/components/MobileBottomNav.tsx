import React from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Compass,
  Home,
  Info,
  Mail,
  Menu,
  Users,
} from 'lucide-react';
import { User } from '../types/round';
import { Avatar } from './Avatar';

export function hasMobileBottomNavEntry(
  pathname: string,
  currentUser: User | null,
  isGroupAdmin: boolean
): boolean {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  if (currentUser) {
    const fourthTabRoute = isGroupAdmin ? '/group-admin' : '/member/groups';
    return (
      normalized === '/member' ||
      normalized === '/member/cagnottes' ||
      normalized === '/member/activity' ||
      normalized === fourthTabRoute ||
      normalized === '/member/profile'
    );
  }

  return (
    normalized === '/public' ||
    normalized === '/about' ||
    normalized === '/contact'
  );
}

interface MobileBottomNavProps {
  currentUser: User | null;
  isGroupAdmin: boolean;
  pathname: string;
  onNavigate: (to: string) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentUser,
  isGroupAdmin,
  pathname,
  onNavigate,
}) => {
  if (!hasMobileBottomNavEntry(pathname, currentUser, isGroupAdmin)) {
    return null;
  }

  const itemClass = (active: boolean) =>
    `flex flex-col items-center justify-center min-h-[48px] gap-1 transition-colors ${
      active
        ? 'text-[#202020] dark:text-[#c9f158]'
        : 'text-[#202020]/40 dark:text-[#f5f5f7]/45'
    }`;

  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const isMemberHome = normalized === '/member';
  const isMemberGroups = normalized === '/member/groups';
  const isMemberActivity = normalized === '/member/activity';
  const isMemberProfile = normalized === '/member/profile';
  const isCagnottes =
    normalized === '/public' || normalized === '/member/cagnottes';
  const isGroupAdminSpace = normalized === '/group-admin';
  const isAbout = normalized === '/about';
  const isContact = normalized === '/contact';

  return (
    <nav
      aria-label="Navigation mobile"
      className="w-full bg-white/80 dark:bg-[#1c1c1f]/85 backdrop-blur-md shadow-[0_-6px_24px_rgba(32,32,32,0.06)] dark:shadow-[0_-6px_24px_rgba(0,0,0,0.45)] px-2 pt-2 pb-safe transition-colors duration-200"
    >
      <div
        className={`grid ${
          currentUser ? 'grid-cols-5' : 'grid-cols-4'
        } items-center max-w-md mx-auto`}
      >
        {currentUser ? (
          <>
            <button
              type="button"
              onClick={() => onNavigate('/member')}
              className={itemClass(isMemberHome)}
            >
              <Home className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Accueil</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/member/cagnottes')}
              className={itemClass(isCagnottes)}
            >
              <Compass className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Cagnottes</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/member/activity')}
              className={itemClass(isMemberActivity)}
            >
              <ArrowLeftRight className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Activité</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onNavigate(isGroupAdmin ? '/group-admin' : '/member/groups')
              }
              className={itemClass(isGroupAdminSpace || isMemberGroups)}
            >
              {isGroupAdmin ? (
                <>
                  <Briefcase className="w-5 h-5" />
                  <span className="text-[10px] font-semibold">Gestion</span>
                </>
              ) : (
                <>
                  <Users className="w-5 h-5" />
                  <span className="text-[10px] font-semibold">Groupes</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/member/profile')}
              className={itemClass(isMemberProfile)}
            >
              <Avatar
                name={currentUser.name}
                src={currentUser.avatarUrl}
                size="xs"
                ring={isMemberProfile}
              />
              <span className="text-[10px] font-semibold">Profil</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onNavigate('/public')}
              className={itemClass(isCagnottes)}
            >
              <Compass className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Cagnottes</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className={itemClass(isAbout)}
            >
              <Info className="w-5 h-5" />
              <span className="text-[10px] font-semibold">À propos</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className={itemClass(isContact)}
            >
              <Mail className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Contact</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className={itemClass(false)}
            >
              <Users className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Connexion</span>
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export interface MobileSpaceNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  badgeCount?: number;
  onClick: () => void;
}

interface MobileSpaceBottomNavProps {
  items: [MobileSpaceNavItem, MobileSpaceNavItem, MobileSpaceNavItem];
  menuLabel?: string;
  menuActive?: boolean;
  menuBadgeDot?: boolean;
  onOpenMenu: () => void;
  ariaLabel?: string;
}

/**
 * 4-button mobile bottom navigation bar for Admin & Group Admin spaces:
 * 3 primary sidebar routes + a 4th Menu button that opens the right sidebar drawer.
 */
export const MobileSpaceBottomNav: React.FC<MobileSpaceBottomNavProps> = ({
  items,
  menuLabel = 'Menu',
  menuActive = false,
  menuBadgeDot = false,
  onOpenMenu,
  ariaLabel = 'Navigation mobile',
}) => {
  const itemClass = (active: boolean) =>
    `relative flex flex-col items-center justify-center min-h-[48px] gap-1 transition-colors ${
      active
        ? 'text-[#202020] dark:text-[#c9f158]'
        : 'text-[#202020]/40 dark:text-[#f5f5f7]/45'
    }`;

  return (
    <nav
      aria-label={ariaLabel}
      className="w-full bg-white/80 dark:bg-[#1c1c1f]/85 backdrop-blur-md shadow-[0_-6px_24px_rgba(32,32,32,0.06)] dark:shadow-[0_-6px_24px_rgba(0,0,0,0.45)] px-2 pt-2 pb-safe transition-colors duration-200"
    >
      <div className="grid grid-cols-4 items-center max-w-md mx-auto">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={itemClass(item.active)}
          >
            <span className="relative inline-flex items-center justify-center">
              {item.icon}
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#c9f158] text-[#202020] text-[9px] font-bold flex items-center justify-center leading-none tabular-nums">
                  {item.badgeCount > 99 ? '99+' : item.badgeCount}
                </span>
              )}
            </span>
            <span className="text-[10px] font-semibold truncate max-w-full px-0.5">
              {item.label}
            </span>
          </button>
        ))}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Ouvrir le menu latéral"
          className={itemClass(menuActive)}
        >
          <span className="relative inline-flex items-center justify-center">
            <Menu className="w-5 h-5" />
            {menuBadgeDot && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#c9f158] ring-2 ring-white dark:ring-[#1c1c1f]"
              />
            )}
          </span>
          <span className="text-[10px] font-semibold">{menuLabel}</span>
        </button>
      </div>
    </nav>
  );
};
