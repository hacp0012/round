import React, { useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { Link, useLocation, useOutlet } from 'react-router';
import { PageTransition } from '../components/PageTransition';
import {
  OfflineIndicator,
  PWAInstallButton,
} from '../components/PWAInstallButton';

interface AuthLayoutProps {
  children?: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  const location = useLocation();
  const outlet = useOutlet();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative h-dvh overflow-hidden md:h-auto md:min-h-dvh md:overflow-visible bg-[#f2f3f5] text-[#202020] dark:bg-[#111113] dark:text-[#f5f5f7] flex flex-col transition-colors duration-200">
      <OfflineIndicator />

      <header className="fixed md:static top-0 left-0 right-0 z-40 bg-[#f2f3f5]/80 dark:bg-[#111113]/85 backdrop-blur-md md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none transition-colors duration-200">
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-safe pb-2 md:pt-3.5 md:pb-2 flex items-center justify-between gap-3">
          <Link
            to="/public"
            className="inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40 rounded-2xl"
          >
            <span className="w-9 h-9 rounded-2xl bg-[#202020] dark:bg-[#c9f158] text-[#c9f158] dark:text-[#141416] font-bold text-lg flex items-center justify-center">
              R.
            </span>
            <span className="text-lg font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
              Round
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <PWAInstallButton compact />
            <Link
              to="/public"
              className="h-9 px-3.5 rounded-full bg-white dark:bg-[#1c1c1f] text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5 hover:bg-[#e7e9ed] dark:hover:bg-[#27272b] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Cagnottes</span>
            </Link>
          </div>
        </div>
      </header>

      <div
        ref={scrollContainerRef}
        data-app-scroll-container="true"
        className="relative z-0 flex-1 min-w-0 min-h-0 h-full overflow-x-hidden overflow-y-auto overscroll-y-contain md:h-auto md:overflow-visible flex flex-col"
      >
        <main className="flex-1 w-full max-w-[460px] mx-auto px-3 sm:px-5 pt-mobile-header pb-4 sm:pb-8 md:py-8 flex flex-col justify-center">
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
            <PageTransition key={location.pathname}>
              {children ?? outlet}
            </PageTransition>
          </AnimatePresence>
        </main>

        <footer className="w-full max-w-5xl mx-auto px-4 py-4 pb-safe flex items-center justify-center gap-4 text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50">
          <Link
            to="/about"
            className="hover:text-[#202020] dark:hover:text-[#f5f5f7] transition-colors"
          >
            À propos
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            to="/contact"
            className="hover:text-[#202020] dark:hover:text-[#f5f5f7] transition-colors"
          >
            Contact
          </Link>
          <span aria-hidden="true">·</span>
          <span>Round</span>
        </footer>
      </div>
    </div>
  );
};
