import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { useDismissableLayer } from '../hooks/useDismissableLayer';
import { useScrollLock } from '../hooks/useScrollLock';
import { IconButton } from './ActionButton';

interface MobileSidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const MobileSidebarDrawer: React.FC<MobileSidebarDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  // Escape key & mobile/browser Back button dismissal
  useDismissableLayer(open, onClose);

  // Reference-counted root/body/scroll-container lock + touch bleed guard
  useScrollLock(open);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 85 || info.velocity.x > 380) {
      onClose();
    }
  };

  const content = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="round-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="md:hidden fixed inset-0 z-50 flex justify-end bg-[#202020]/45 dark:bg-black/65 backdrop-blur-[2px] overscroll-none"
        >
          <motion.aside
            key="round-right-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            data-scroll-lock-dialog="true"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0.04, right: 0.6 }}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            className="w-[84vw] max-w-[310px] h-full bg-white dark:bg-[#1c1c1f] text-[#202020] dark:text-[#f5f5f7] rounded-l-[28px] shadow-[-12px_0_36px_rgba(0,0,0,0.16)] dark:shadow-[-12px_0_36px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden overscroll-contain will-change-transform"
          >
            {/* Header du drawer */}
            <div className="px-5 pt-safe pb-3.5 border-b border-[#202020]/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-2xl bg-[#202020] dark:bg-[#c9f158] text-[#c9f158] dark:text-[#141416] font-bold text-lg flex items-center justify-center shrink-0">
                  R.
                </span>
                <div className="min-w-0">
                  <p className="text-base font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] leading-none truncate">
                    {title}
                  </p>
                  {subtitle && (
                    <p className="text-[11px] font-semibold text-[#202020]/50 dark:text-[#f5f5f7]/50 mt-1 truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <IconButton
                onClick={onClose}
                aria-label="Fermer le menu"
                size="sm"
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            {/* Contenu défilant de la sidebar */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar p-4">
              {children}
            </div>

            {/* Pied de drawer (PWA install, profil...) */}
            {footer && (
              <div className="px-4 pt-3 pb-safe border-t border-[#202020]/[0.06] dark:border-white/[0.06] shrink-0 space-y-2">
                {footer}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') {
    return content;
  }

  return createPortal(content, document.body);
};
