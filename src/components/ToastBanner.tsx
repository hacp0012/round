import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface ToastBannerProps {
  message: string | null;
  onDismiss: () => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({
  message,
  onDismiss,
}) => {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[#202020] dark:bg-[#27272b] text-white text-xs sm:text-sm font-medium rounded-[18px] sm:rounded-[20px] px-3.5 py-2.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3"
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fermer la notification"
            className="text-white/60 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
