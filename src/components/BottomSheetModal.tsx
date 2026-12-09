import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  PanInfo,
  useDragControls,
} from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { useDismissableLayer } from '../hooks/useDismissableLayer';
import { useScrollLock } from '../hooks/useScrollLock';
import { IconButton } from './ActionButton';

interface BottomSheetModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

function useIsMobileViewport() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  onBack,
  maxWidthClass = 'sm:max-w-[460px]',
  children,
}) => {
  const isMobile = useIsMobileViewport();
  const dragControls = useDragControls();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const touchStartYRef = useRef<number | null>(null);

  // Escape key & mobile/browser Back button dismissal (race-free across chained modals)
  useDismissableLayer(open, onClose);

  // Reference-counted root/body scroll lock + touch scroll-bleed guard while open
  useScrollLock(open);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 95 || info.velocity.y > 420) {
      onClose();
    }
  };

  // Allow dragging down from the body area only when scrolled to top on mobile
  const handleBodyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobile) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest('input, textarea, select, button, a, [role="switch"]')
    ) {
      return;
    }
    const scroller = scrollContainerRef.current;
    if (scroller && scroller.scrollTop <= 0) {
      touchStartYRef.current = e.clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleBodyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobile || touchStartYRef.current === null) return;
    const deltaY = e.clientY - touchStartYRef.current;
    const scroller = scrollContainerRef.current;
    if (deltaY > 10 && (!scroller || scroller.scrollTop <= 0)) {
      touchStartYRef.current = null;
      dragControls.start(e);
    } else if (deltaY < -6) {
      touchStartYRef.current = null;
    }
  };

  const handleBodyPointerUp = () => {
    touchStartYRef.current = null;
  };

  const content = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="round-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202020]/45 dark:bg-black/65 backdrop-blur-[2px] p-0 sm:p-4 overscroll-none"
        >
          <motion.div
            key={isMobile ? 'sheet-mobile' : 'sheet-desktop'}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            data-scroll-lock-dialog="true"
            initial={
              isMobile
                ? { y: '100%', opacity: 0.9 }
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={
              isMobile
                ? { y: 0, opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              isMobile
                ? { y: '100%', opacity: 0.9 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{
              duration: isMobile ? 0.26 : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            drag={isMobile ? 'y' : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.75 }}
            onDragEnd={isMobile ? handleDragEnd : undefined}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} bg-white dark:bg-[#1c1c1f] text-[#202020] dark:text-[#f5f5f7] rounded-t-[28px] sm:rounded-[30px] max-h-[92dvh] flex flex-col overflow-hidden overscroll-contain will-change-transform`}
          >
            {/* Tactile drag zone: grab handle + header */}
            <div
              onPointerDown={(e) => {
                if (!isMobile) return;
                const target = e.target as HTMLElement | null;
                if (target && target.closest('button')) return;
                dragControls.start(e);
              }}
              className="touch-none select-none px-4 pt-2.5 pb-3 sm:px-6 sm:pt-5 sm:pb-4 shrink-0"
            >
              <div
                aria-hidden="true"
                className="sm:hidden w-10 h-1.5 rounded-full bg-[#202020]/15 dark:bg-white/20 mx-auto mb-3"
              />
              <div className="flex items-center justify-between gap-2.5">
                {onBack ? (
                  <IconButton
                    onClick={onBack}
                    aria-label="Retour"
                    className="w-10 h-10"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </IconButton>
                ) : null}

                <div className={onBack ? 'text-center flex-1 min-w-0' : 'min-w-0'}>
                  {subtitle && (
                    <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 truncate">
                      {subtitle}
                    </p>
                  )}
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] truncate">
                    {title}
                  </h2>
                </div>

                <IconButton
                  onClick={onClose}
                  aria-label="Fermer"
                  className="w-10 h-10"
                >
                  <X className="w-5 h-5" />
                </IconButton>
              </div>
            </div>

            {/* Scrollable body */}
            <div
              ref={scrollContainerRef}
              onPointerDown={handleBodyPointerDown}
              onPointerMove={handleBodyPointerMove}
              onPointerUp={handleBodyPointerUp}
              onPointerCancel={handleBodyPointerUp}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar px-4 pb-5 sm:px-6 sm:pb-6 pb-safe"
            >
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') {
    return content;
  }

  return createPortal(content, document.body);
};
