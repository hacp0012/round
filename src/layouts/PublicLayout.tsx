import React, { useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Bell,
  BellOff,
  BellRing,
  Compass,
  Info,
  LayoutDashboard,
  Loader2,
  Mail,
} from 'lucide-react';
import { useLocation, useNavigate, useOutlet } from 'react-router';
import {
  ActionButton,
  Avatar,
  MobileMoneySheet,
  OfflineIndicator,
  PageTransition,
  PWAInstallButton,
  ToastBanner,
} from '../components';
import { useRound } from '../context/RoundContext';
import { ContributionSheet } from '../types/round';

interface PublicLayoutProps {
  activePaymentSheet: ContributionSheet | null;
  onClosePaymentSheet: () => void;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  activePaymentSheet,
  onClosePaymentSheet,
}) => {
  const {
    currentUser,
    isSuperAdmin,
    pushSupported,
    pushPermission,
    pushEnabled,
    pushBusy,
    enablePush,
    disablePush,
  } = useRound();
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  const showPushToast = (msg: string) => {
    setPushFeedback(msg);
    setTimeout(() => setPushFeedback(null), 4000);
  };

  const handleTogglePublicPush = async () => {
    if (pushBusy) return;
    if (pushEnabled) {
      await disablePush();
      showPushToast('Notifications Push désactivées sur cet appareil.');
      return;
    }
    const res = await enablePush();
    if (res.ok) {
      showPushToast(
        currentUser
          ? 'Notifications Push activées (cagnottes publiques, fiches de vos groupes et invitations).'
          : 'Notifications Push activées ! Vous serez averti dès qu’une nouvelle cagnotte publique est publiée.'
      );
    } else {
      showPushToast(
        res.error ?? 'Impossible d’activer les notifications Push.'
      );
    }
  };

  const isPublic = location.pathname === '/public';
  const isAbout = location.pathname === '/about';
  const isContact = location.pathname === '/contact';

  const navLinkClass = (active: boolean) =>
    `h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
      active
        ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416] dark:font-bold'
        : 'text-[#202020]/65 hover:text-[#202020] hover:bg-[#f2f3f5] dark:text-[#f5f5f7]/65 dark:hover:text-[#f5f5f7] dark:hover:bg-[#252529]'
    }`;

  const workspaceRoute = isSuperAdmin ? '/admin' : '/member';

  return (
    <div className="relative h-dvh overflow-hidden md:h-auto md:min-h-dvh md:overflow-visible bg-[#f2f3f5] text-[#202020] dark:bg-[#111113] dark:text-[#f5f5f7] flex flex-col transition-colors duration-200">
      <OfflineIndicator />

      <header className="fixed md:sticky top-0 left-0 right-0 z-40 pt-[env(safe-area-inset-top,0px)] bg-white/85 dark:bg-[#1c1c1f]/90 backdrop-blur-md border-b border-[#202020]/[0.06] dark:border-white/[0.06] transition-colors">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/public')}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="w-9 h-9 rounded-2xl bg-[#202020] dark:bg-[#c9f158] text-[#c9f158] dark:text-[#141416] font-bold text-lg flex items-center justify-center">
                R.
              </span>
              <span className="text-lg font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
                Round
              </span>
            </button>

            <nav
              aria-label="Navigation publique"
              className="hidden md:flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => navigate('/public')}
                className={navLinkClass(isPublic)}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Cagnottes</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className={navLinkClass(isAbout)}
              >
                <Info className="w-3.5 h-3.5" />
                <span>À propos</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className={navLinkClass(isContact)}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contact</span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {pushSupported && (
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => void handleTogglePublicPush()}
                title={
                  pushPermission === 'denied'
                    ? 'Notifications bloquées dans les paramètres du navigateur'
                    : pushEnabled
                      ? 'Notifications Push activées (cliquer pour désactiver)'
                      : 'Activer les notifications pour les nouvelles cagnottes publiques'
                }
                className={`h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  pushEnabled
                    ? 'bg-[#c9f158] text-[#202020] hover:bg-[#bce845]'
                    : 'bg-[#f2f3f5] text-[#202020]/75 hover:bg-[#e7e9ed] dark:bg-[#252529] dark:text-[#f5f5f7]/80 dark:hover:bg-[#313137]'
                }`}
              >
                {pushBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : pushEnabled ? (
                  <BellRing className="w-3.5 h-3.5" />
                ) : pushPermission === 'denied' ? (
                  <BellOff className="w-3.5 h-3.5" />
                ) : (
                  <Bell className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {pushEnabled ? 'Alertes actives' : 'Alertes'}
                </span>
              </button>
            )}

            <PWAInstallButton compact />

            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate(workspaceRoute)}
                className="h-10 pl-1.5 pr-3.5 rounded-full bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] inline-flex items-center gap-2 text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] transition-colors"
              >
                <Avatar
                  name={currentUser.name}
                  src={currentUser.avatarUrl}
                  size="xs"
                />
                <span className="hidden sm:inline">Mon espace</span>
                <LayoutDashboard className="w-3.5 h-3.5 sm:hidden" />
              </button>
            ) : (
              <>
                <ActionButton
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/login')}
                >
                  Connexion
                </ActionButton>
                <ActionButton
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                  className="hidden sm:inline-flex"
                >
                  Créer un compte
                </ActionButton>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile reading scroll container (z-0) so its scrollbar glides behind the elevated z-40 Header & Bottom Nav */}
      <div
        ref={scrollContainerRef}
        data-app-scroll-container="true"
        className="relative z-0 flex-1 min-w-0 min-h-0 h-full overflow-x-hidden overflow-y-auto overscroll-y-contain md:h-auto md:overflow-visible flex flex-col"
      >
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-public-mobile-header md:pt-5 pb-mobile-nav md:pb-10">
          <ToastBanner
            message={pushFeedback}
            onDismiss={() => setPushFeedback(null)}
          />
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

      <nav
        aria-label="Navigation publique mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/85 dark:bg-[#1c1c1f]/90 backdrop-blur-md shadow-[0_-6px_24px_rgba(32,32,32,0.06)] dark:shadow-[0_-6px_24px_rgba(0,0,0,0.45)] px-2 pt-2 pb-safe"
      >
        <div className="grid grid-cols-4 items-center max-w-md mx-auto">
          <button
            type="button"
            onClick={() => navigate('/public')}
            className={`flex flex-col items-center justify-center min-h-[48px] gap-1 ${
              isPublic
                ? 'text-[#202020] dark:text-[#c9f158]'
                : 'text-[#202020]/45 dark:text-[#f5f5f7]/45'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Cagnottes</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/about')}
            className={`flex flex-col items-center justify-center min-h-[48px] gap-1 ${
              isAbout
                ? 'text-[#202020] dark:text-[#c9f158]'
                : 'text-[#202020]/45 dark:text-[#f5f5f7]/45'
            }`}
          >
            <Info className="w-5 h-5" />
            <span className="text-[10px] font-semibold">À propos</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className={`flex flex-col items-center justify-center min-h-[48px] gap-1 ${
              isContact
                ? 'text-[#202020] dark:text-[#c9f158]'
                : 'text-[#202020]/45 dark:text-[#f5f5f7]/45'
            }`}
          >
            <Mail className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Contact</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(currentUser ? workspaceRoute : '/login')}
            className="flex flex-col items-center justify-center min-h-[48px] gap-1 text-[#202020]/55 dark:text-[#f5f5f7]/55"
          >
            {currentUser ? (
              <>
                <Avatar
                  name={currentUser.name}
                  src={currentUser.avatarUrl}
                  size="xs"
                />
                <span className="text-[10px] font-semibold">Espace</span>
              </>
            ) : (
              <>
                <LayoutDashboard className="w-5 h-5" />
                <span className="text-[10px] font-semibold">Connexion</span>
              </>
            )}
          </button>
        </div>
      </nav>

      <MobileMoneySheet
        sheet={activePaymentSheet}
        onClose={onClosePaymentSheet}
      />
    </div>
  );
};
