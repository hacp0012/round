import React, { useMemo, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  ArrowLeftRight,
  Bell,
  Briefcase,
  Compass,
  Home,
  Shield,
  Users,
} from 'lucide-react';
import { useLocation, useNavigate, useOutlet } from 'react-router';
import {
  ActionButton,
  Avatar,
  hasMobileBottomNavEntry,
  MobileBottomNav,
  MobileMoneySheet,
  MobileTopHeader,
  OfflineIndicator,
  PageTransition,
  PWAInstallButton,
  StatusBadge,
} from '../components';
import { useRound } from '../context/RoundContext';
import { ContributionSheet } from '../types/round';

interface MemberLayoutProps {
  activePaymentSheet: ContributionSheet | null;
  onClosePaymentSheet: () => void;
}

export const MemberLayout: React.FC<MemberLayoutProps> = ({
  activePaymentSheet,
  onClosePaymentSheet,
}) => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    isGroupAdmin,
    managedGroups,
    unreadNotificationsCount,
  } = useRound();
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const showBottomNav = hasMobileBottomNavEntry(
    location.pathname,
    currentUser,
    isGroupAdmin
  );

  const pendingInvitesCount = useMemo(() => {
    if (!currentUser) return 0;
    return state.groupMembers.filter(
      (m) => m.userId === currentUser.id && m.status === 'invited'
    ).length;
  }, [state.groupMembers, currentUser]);

  const pendingModerationCount = useMemo(() => {
    if (!isSuperAdmin) return 0;
    const sheets = state.sheets.filter(
      (s) => s.visibility === 'public' && s.status === 'pending_approval'
    ).length;
    const withdrawals = state.withdrawals.filter(
      (w) => w.status === 'pending' || w.status === 'processing'
    ).length;
    return sheets + withdrawals;
  }, [isSuperAdmin, state.sheets, state.withdrawals]);

  const navBtnClass = (active: boolean) =>
    `w-full h-10 px-3.5 rounded-2xl flex items-center justify-between gap-2 text-sm font-semibold transition-colors ${
      active
        ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416] dark:font-bold'
        : 'text-[#202020]/70 hover:bg-[#f2f3f5] hover:text-[#202020] dark:text-[#f5f5f7]/70 dark:hover:bg-[#252529] dark:hover:text-[#f5f5f7]'
    }`;

  const isHome = location.pathname === '/member';
  const isGroups = location.pathname.startsWith('/member/groups');
  const isActivity = location.pathname === '/member/activity';
  const isCagnottes = location.pathname === '/member/cagnottes';
  const isNotifications = location.pathname === '/member/notifications';
  const isProfile = location.pathname === '/member/profile';

  return (
    <div className="relative h-dvh overflow-hidden md:h-auto md:min-h-dvh md:overflow-visible bg-[#f2f3f5] text-[#202020] dark:bg-[#111113] dark:text-[#f5f5f7] flex flex-col md:flex-row transition-colors duration-200">
      <aside className="hidden md:flex md:flex-col md:w-[252px] lg:w-[268px] shrink-0 bg-white dark:bg-[#1c1c1f] sticky top-0 h-dvh p-5 justify-between overflow-y-auto no-scrollbar transition-colors duration-200">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate('/member')}
            className="flex items-center gap-2.5 px-2 text-left"
          >
            <span className="w-10 h-10 rounded-2xl bg-[#202020] dark:bg-[#c9f158] text-[#c9f158] dark:text-[#141416] font-bold text-xl flex items-center justify-center">
              R.
            </span>
            <div>
              <span className="block text-xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] leading-none">
                Round
              </span>
              <span className="block text-[10px] font-semibold text-[#202020]/45 dark:text-[#f5f5f7]/45 mt-1">
                Espace Membre
              </span>
            </div>
          </button>

          <nav className="space-y-1" aria-label="Navigation Espace Membre">
            <p className="px-3 text-[11px] font-semibold text-[#202020]/40 dark:text-[#f5f5f7]/40 mb-1.5">
              Mon compte
            </p>
            <button
              type="button"
              onClick={() => navigate('/member')}
              className={navBtnClass(isHome)}
            >
              <span className="flex items-center gap-3">
                <Home className="w-4 h-4 shrink-0" />
                <span>Accueil</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/member/groups')}
              className={navBtnClass(isGroups)}
            >
              <span className="flex items-center gap-3">
                <Users className="w-4 h-4 shrink-0" />
                <span>Mes groupes</span>
              </span>
              {pendingInvitesCount > 0 && (
                <StatusBadge
                  label={String(pendingInvitesCount)}
                  tone={isGroups ? 'dark' : 'lime'}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/member/cagnottes')}
              className={navBtnClass(isCagnottes)}
            >
              <span className="flex items-center gap-3">
                <Compass className="w-4 h-4 shrink-0" />
                <span>Cagnottes publiques</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/member/activity')}
              className={navBtnClass(isActivity)}
            >
              <span className="flex items-center gap-3">
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                <span>Transactions</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/member/notifications')}
              className={navBtnClass(isNotifications)}
            >
              <span className="flex items-center gap-3">
                <Bell className="w-4 h-4 shrink-0" />
                <span>Notifications</span>
              </span>
              {unreadNotificationsCount > 0 && (
                <StatusBadge
                  label={String(unreadNotificationsCount)}
                  tone={isNotifications ? 'dark' : 'lime'}
                />
              )}
            </button>

            {(isGroupAdmin || isSuperAdmin) && (
              <div className="pt-3.5">
                <p className="px-3 text-[11px] font-semibold text-[#202020]/40 dark:text-[#f5f5f7]/40 mb-1.5">
                  Espaces d’administration
                </p>

                {isGroupAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate('/group-admin')}
                    className={navBtnClass(false)}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Briefcase className="w-4 h-4 shrink-0" />
                      <span className="truncate">Gestion de mes groupes</span>
                    </span>
                    <StatusBadge
                      label={String(managedGroups.length)}
                      tone="lime"
                    />
                  </button>
                )}

                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className={`${navBtnClass(false)} mt-1`}
                  >
                    <span className="flex items-center gap-3">
                      <Shield className="w-4 h-4 shrink-0" />
                      <span>Administration</span>
                    </span>
                    {pendingModerationCount > 0 && (
                      <StatusBadge
                        label={String(pendingModerationCount)}
                        tone="lime"
                      />
                    )}
                  </button>
                )}
              </div>
            )}
          </nav>
        </div>

        <div className="space-y-2 pt-4">
          <PWAInstallButton fullWidth />

          {currentUser ? (
            <button
              type="button"
              onClick={() => navigate('/member/profile')}
              className={`w-full p-2.5 rounded-[20px] flex items-center gap-3 text-left transition-colors ${
                isProfile
                  ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                  : 'bg-[#f2f3f5] text-[#202020] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:text-[#f5f5f7] dark:hover:bg-[#313137]'
              }`}
            >
              <Avatar
                name={currentUser.name}
                src={currentUser.avatarUrl}
                size="sm"
                ring={isProfile}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{currentUser.name}</p>
                <p
                  className={`text-[11px] truncate ${
                    isProfile
                      ? 'text-[#c9f158] dark:text-[#141416]/75'
                      : 'text-[#202020]/55 dark:text-[#f5f5f7]/55'
                  }`}
                >
                  {isSuperAdmin
                    ? 'Super Administrateur'
                    : isGroupAdmin
                      ? `Membre · ${managedGroups.length} groupe(s) géré(s)`
                      : 'Membre'}
                </p>
              </div>
            </button>
          ) : (
            <ActionButton fullWidth onClick={() => navigate('/login')}>
              Connexion / Inscription
            </ActionButton>
          )}
        </div>
      </aside>

      <OfflineIndicator />

      {/* Mobile reading scroll container (z-0) so its scrollbar glides behind the elevated z-40 App Bar & Bottom Nav */}
      <div
        ref={scrollContainerRef}
        data-app-scroll-container="true"
        className="relative z-0 flex-1 min-w-0 min-h-0 h-full overflow-x-hidden overflow-y-auto overscroll-y-contain md:h-auto md:overflow-visible flex flex-col"
      >
        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-mobile-header md:pt-7 ${
            showBottomNav ? 'pb-mobile-nav' : 'pb-mobile-clean'
          } md:pb-8`}
        >
          <AnimatePresence
            mode="wait"
            initial={false}
            onExitComplete={() => {
              scrollContainerRef.current?.scrollTo({
                top: 0,
                behavior: 'instant' as ScrollBehavior,
              });
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
          >
            <PageTransition key={location.pathname}>{outlet}</PageTransition>
          </AnimatePresence>
        </main>
      </div>

      {/* Elevated mobile chrome layer (z-40) over the reading area & scrollbar */}
      <div className="md:hidden fixed inset-0 z-40 pointer-events-none flex flex-col justify-between">
        <div className="pointer-events-auto">
          <MobileTopHeader
            currentUser={currentUser}
            isSuperAdmin={isSuperAdmin}
            pathname={location.pathname}
            unreadNotificationsCount={unreadNotificationsCount}
            pendingModerationCount={pendingModerationCount}
            onNavigate={(to) => navigate(to)}
          />
        </div>

        {showBottomNav && (
          <div className="pointer-events-auto mt-auto">
            <MobileBottomNav
              currentUser={currentUser}
              isGroupAdmin={isGroupAdmin}
              pathname={location.pathname}
              onNavigate={(to) => navigate(to)}
            />
          </div>
        )}
      </div>

      <MobileMoneySheet
        sheet={activePaymentSheet}
        onClose={onClosePaymentSheet}
      />
    </div>
  );
};
