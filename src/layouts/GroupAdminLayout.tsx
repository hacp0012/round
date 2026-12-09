import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Bell,
  Briefcase,
  FileSpreadsheet,
  Home,
  Shield,
  Wallet,
} from 'lucide-react';
import { useLocation, useNavigate, useOutlet } from 'react-router';
import {
  ActionButton,
  Avatar,
  MobileMoneySheet,
  MobileSidebarDrawer,
  MobileSpaceBottomNav,
  MobileTopHeader,
  OfflineIndicator,
  PageTransition,
  PWAInstallButton,
  StatusBadge,
} from '../components';
import { useRound } from '../context/RoundContext';
import { ContributionSheet } from '../types/round';

interface GroupAdminLayoutProps {
  activePaymentSheet: ContributionSheet | null;
  onClosePaymentSheet: () => void;
}

export const GroupAdminLayout: React.FC<GroupAdminLayoutProps> = ({
  activePaymentSheet,
  onClosePaymentSheet,
}) => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    managedGroups,
    unreadNotificationsCount,
  } = useRound();
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const normalizedPath =
    location.pathname.length > 1
      ? location.pathname.replace(/\/+$/, '')
      : location.pathname;

  const isGroupsHome = normalizedPath === '/group-admin';
  const isGroupsSection =
    isGroupsHome || normalizedPath.startsWith('/group-admin/groups/');
  const isSheets = normalizedPath === '/group-admin/sheets';
  const isWithdrawals = normalizedPath === '/group-admin/withdrawals';

  // Bottom nav visible uniquement sur les 3 pages principales du barra (pas sur le détail d'un groupe)
  const showBottomNav = isGroupsHome || isSheets || isWithdrawals;

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const managedIds = useMemo(
    () => new Set(managedGroups.map((g) => g.id)),
    [managedGroups]
  );

  const pendingWithdrawalsCount = useMemo(
    () =>
      state.withdrawals.filter(
        (w) =>
          managedIds.has(w.groupId) &&
          (w.status === 'pending' || w.status === 'processing')
      ).length,
    [state.withdrawals, managedIds]
  );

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

  const handleNav = (to: string) => {
    setDrawerOpen(false);
    navigate(to);
  };

  const renderSidebarNav = () => (
    <nav
      className="space-y-1"
      aria-label="Navigation Administrateur de Groupe"
    >
      <p className="px-3 text-[11px] font-semibold text-[#202020]/40 dark:text-[#f5f5f7]/40 mb-1.5">
        Gestion de mes groupes
      </p>

      <button
        type="button"
        onClick={() => handleNav('/group-admin')}
        className={navBtnClass(isGroupsSection)}
      >
        <span className="flex items-center gap-3">
          <Briefcase className="w-4 h-4 shrink-0" />
          <span>Mes groupes</span>
        </span>
        <StatusBadge
          label={String(managedGroups.length)}
          tone={isGroupsSection ? 'dark' : 'lime'}
        />
      </button>

      <button
        type="button"
        onClick={() => handleNav('/group-admin/sheets')}
        className={`${navBtnClass(isSheets)} mt-1`}
      >
        <span className="flex items-center gap-3">
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>Fiches & Collectes</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => handleNav('/group-admin/withdrawals')}
        className={`${navBtnClass(isWithdrawals)} mt-1`}
      >
        <span className="flex items-center gap-3">
          <Wallet className="w-4 h-4 shrink-0" />
          <span>Trésorerie & Retraits</span>
        </span>
        {pendingWithdrawalsCount > 0 && (
          <StatusBadge
            label={String(pendingWithdrawalsCount)}
            tone={isWithdrawals ? 'dark' : 'lime'}
          />
        )}
      </button>

      <div className="pt-3.5">
        <p className="px-3 text-[11px] font-semibold text-[#202020]/40 dark:text-[#f5f5f7]/40 mb-1.5">
          Navigation rapide
        </p>

        <button
          type="button"
          onClick={() => handleNav('/member')}
          className={navBtnClass(false)}
        >
          <span className="flex items-center gap-3">
            <Home className="w-4 h-4 shrink-0" />
            <span>Espace Membre</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleNav('/member/notifications')}
          className={`${navBtnClass(false)} mt-1`}
        >
          <span className="flex items-center gap-3">
            <Bell className="w-4 h-4 shrink-0" />
            <span>Notifications</span>
          </span>
          {unreadNotificationsCount > 0 && (
            <StatusBadge
              label={String(unreadNotificationsCount)}
              tone="lime"
            />
          )}
        </button>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => handleNav('/admin')}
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
    </nav>
  );

  const renderSidebarFooter = () => (
    <>
      <PWAInstallButton fullWidth />

      {currentUser ? (
        <button
          type="button"
          onClick={() => handleNav('/member/profile')}
          className="w-full p-2.5 rounded-[20px] flex items-center gap-3 text-left transition-colors bg-[#f2f3f5] text-[#202020] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:text-[#f5f5f7] dark:hover:bg-[#313137]"
        >
          <Avatar
            name={currentUser.name}
            src={currentUser.avatarUrl}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold truncate">{currentUser.name}</p>
            <p className="text-[11px] truncate text-[#202020]/55 dark:text-[#f5f5f7]/55">
              Admin de {managedGroups.length} groupe
              {managedGroups.length > 1 ? 's' : ''}
            </p>
          </div>
        </button>
      ) : (
        <ActionButton fullWidth onClick={() => handleNav('/login')}>
          Connexion
        </ActionButton>
      )}
    </>
  );

  return (
    <div className="relative h-dvh overflow-hidden md:h-auto md:min-h-dvh md:overflow-visible bg-[#f2f3f5] text-[#202020] dark:bg-[#111113] dark:text-[#f5f5f7] flex flex-col md:flex-row transition-colors duration-200">
      <aside className="hidden md:flex md:flex-col md:w-[252px] lg:w-[268px] shrink-0 bg-white dark:bg-[#1c1c1f] sticky top-0 h-dvh p-5 justify-between overflow-y-auto no-scrollbar transition-colors duration-200">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate('/group-admin')}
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
                Admin de Groupe
              </span>
            </div>
          </button>

          {renderSidebarNav()}
        </div>

        <div className="space-y-2 pt-4">{renderSidebarFooter()}</div>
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
            <MobileSpaceBottomNav
              ariaLabel="Navigation mobile Admin de Groupe"
              items={[
                {
                  id: 'groups',
                  label: 'Groupes',
                  icon: <Briefcase className="w-5 h-5" />,
                  active: isGroupsHome,
                  onClick: () => navigate('/group-admin'),
                },
                {
                  id: 'sheets',
                  label: 'Fiches',
                  icon: <FileSpreadsheet className="w-5 h-5" />,
                  active: isSheets,
                  onClick: () => navigate('/group-admin/sheets'),
                },
                {
                  id: 'withdrawals',
                  label: 'Retraits',
                  icon: <Wallet className="w-5 h-5" />,
                  active: isWithdrawals,
                  badgeCount: pendingWithdrawalsCount,
                  onClick: () => navigate('/group-admin/withdrawals'),
                },
              ]}
              menuActive={drawerOpen}
              menuBadgeDot={
                unreadNotificationsCount > 0 || pendingModerationCount > 0
              }
              onOpenMenu={() => setDrawerOpen(true)}
            />
          </div>
        )}
      </div>

      <MobileSidebarDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Round"
        subtitle="Admin de Groupe"
        footer={renderSidebarFooter()}
      >
        {renderSidebarNav()}
      </MobileSidebarDrawer>

      <MobileMoneySheet
        sheet={activePaymentSheet}
        onClose={onClosePaymentSheet}
      />
    </div>
  );
};
