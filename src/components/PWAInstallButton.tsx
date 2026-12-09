import React, { useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <ActionButton
        variant="lime"
        size={compact ? 'sm' : 'md'}
        fullWidth={fullWidth}
        onClick={() => {
          void install();
        }}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Installer' : 'Installer l’app Round'}</span>
      </ActionButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <ActionButton
          variant="secondary"
          size={compact ? 'sm' : 'md'}
          fullWidth={fullWidth}
          onClick={() => setShowIOSGuide(true)}
        >
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span>{compact ? 'Installer' : 'Installer sur iOS'}</span>
        </ActionButton>

        <BottomSheetModal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Installer Round sur iPhone / iPad"
          subtitle="Application Web Progressive"
          maxWidthClass="sm:max-w-[420px]"
        >
          <div className="space-y-4">
            <div className="rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] p-4 space-y-2.5 text-sm text-[#202020]/80 dark:text-[#f5f5f7]/80">
              <p>
                <strong className="text-[#202020] dark:text-[#f5f5f7]">1.</strong>{' '}
                Appuyez sur le bouton <strong>Partager</strong> dans la barre de
                Safari.
              </p>
              <p>
                <strong className="text-[#202020] dark:text-[#f5f5f7]">2.</strong>{' '}
                Faites défiler et sélectionnez{' '}
                <strong>Sur l’écran d’accueil</strong>.
              </p>
              <p>
                <strong className="text-[#202020] dark:text-[#f5f5f7]">3.</strong>{' '}
                Confirmez avec <strong>Ajouter</strong> pour lancer Round en
                plein écran.
              </p>
            </div>
            <ActionButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setShowIOSGuide(false)}
            >
              Compris
            </ActionButton>
          </div>
        </BottomSheetModal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 bg-[#202020] dark:bg-[#27272b] text-white px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 shadow-lg whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#c9f158] shrink-0" />
      <span>Mode hors-ligne — Données locales actives</span>
    </div>
  );
};
