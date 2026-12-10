import React from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  ChevronRight,
  Info,
  LogOut,
  Mail,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import { Link } from 'react-router';
import { useTheme } from '../context/ThemeContext';
import { AppSpace } from '../types/round';
import { PWAInstallButton } from './PWAInstallButton';
import { SurfaceCard } from './SurfaceCard';
import { ToggleSwitch } from './ToggleSwitch';

interface SettingsCardProps {
  isGroupAdmin: boolean;
  isSuperAdmin: boolean;
  notifInvites: boolean;
  hideAmounts: boolean;
  pushSupported?: boolean;
  pushEnabled?: boolean;
  pushBlocked?: boolean;
  pushBusy?: boolean;
  onTogglePush?: (next: boolean) => void;
  onToggleNotif: (next: boolean) => void;
  onToggleHide: (next: boolean) => void;
  onSwitchSpace: (space: AppSpace) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const SettingsCard: React.FC<SettingsCardProps> = ({
  isGroupAdmin,
  isSuperAdmin,
  notifInvites,
  hideAmounts,
  pushSupported = false,
  pushEnabled = false,
  pushBlocked = false,
  pushBusy = false,
  onTogglePush,
  onToggleNotif,
  onToggleHide,
  onSwitchSpace,
  onOpenAuth,
  onLogout,
}) => {
  const { theme, setTheme } = useTheme();

  return (
    <SurfaceCard tone="white" padding="md" className="space-y-0.5 sm:space-y-1">
      <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
        <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
          Paramètres & Espaces
        </h2>
        <PWAInstallButton compact />
      </div>

      {/* Exclusive Light / Dark Mode Switcher (restricted strictly to User Account Settings) */}
      <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
            Apparence du compte
          </p>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-0.5">
            Choisissez le thème clair ou sombre (synchronisé avec la barre
            système)
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Sélection du thème"
          className="inline-flex items-center p-1 rounded-full bg-[#f2f3f5] dark:bg-[#252529] shrink-0 self-start sm:self-auto"
        >
          <button
            type="button"
            role="radio"
            aria-checked={theme === 'light'}
            onClick={() => setTheme('light')}
            className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
              theme === 'light'
                ? 'bg-white text-[#202020] shadow-xs'
                : 'text-[#202020]/60 dark:text-[#f5f5f7]/60 hover:text-[#202020] dark:hover:text-[#f5f5f7]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Clair</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={theme === 'dark'}
            onClick={() => setTheme('dark')}
            className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
              theme === 'dark'
                ? 'bg-[#c9f158] text-[#141416] font-bold'
                : 'text-[#202020]/60 dark:text-[#f5f5f7]/60 hover:text-[#202020] dark:hover:text-[#f5f5f7]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Sombre</span>
          </button>
        </div>
      </div>

      {pushSupported && onTogglePush && (
        <div className="border-t border-[#f2f3f5] dark:border-white/[0.06]">
          <ToggleSwitch
            checked={pushEnabled}
            onChange={(next) => {
              if (!pushBusy) onTogglePush(next);
            }}
            label={
              pushBusy
                ? 'Notifications Push (synchronisation...)'
                : 'Notifications Push sur cet appareil'
            }
            description={
              pushBlocked
                ? 'Bloquées par le navigateur — autorisez Round dans les paramètres du site'
                : 'Nouvelles fiches de vos groupes, cagnottes publiques et invitations (même app fermée)'
            }
          />
        </div>
      )}

      <div className="border-t border-[#f2f3f5] dark:border-white/[0.06]">
        <ToggleSwitch
          checked={notifInvites}
          onChange={onToggleNotif}
          label="Alertes d’invitations"
          description="Notifier avant d’intégrer un nouveau groupe"
        />
      </div>

      <div className="border-t border-[#f2f3f5] dark:border-white/[0.06]">
        <ToggleSwitch
          checked={hideAmounts}
          onChange={onToggleHide}
          label="Confidentialité des soldes"
          description="Masquer les montants sur l’accueil"
        />
      </div>

      {isGroupAdmin && (
        <button
          type="button"
          onClick={() => onSwitchSpace('group-admin')}
          className="w-full py-3 sm:py-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06] flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Briefcase className="w-4 h-4 text-[#202020] dark:text-[#f5f5f7]" />
            <div>
              <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
                Espace Gestion de mes Groupes
              </p>
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
                Configurer vos groupes, inviter, lancer des fiches et retirer
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40" />
        </button>
      )}

      {isSuperAdmin && (
        <button
          type="button"
          onClick={() => onSwitchSpace('admin')}
          className="w-full py-3 sm:py-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06] flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Shield className="w-4 h-4 text-[#202020] dark:text-[#f5f5f7]" />
            <div>
              <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
                Espace Super Administration
              </p>
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
                Groupes, modération publique, décaissements et utilisateurs
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40" />
        </button>
      )}

      <Link
        to="/about"
        className="w-full py-3 sm:py-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06] flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <Info className="w-4 h-4 text-[#202020] dark:text-[#f5f5f7]" />
          <div>
            <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
              À propos
            </p>
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Découvrir la mission et les valeurs de Round
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40" />
      </Link>

      <Link
        to="/contact"
        className="w-full py-3 sm:py-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06] flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <Mail className="w-4 h-4 text-[#202020] dark:text-[#f5f5f7]" />
          <div>
            <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
              Contact
            </p>
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Assistance, coordonnées et formulaire de contact
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40" />
      </Link>

      <button
        type="button"
        onClick={onOpenAuth}
        className="w-full py-3 sm:py-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06] flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <ArrowLeftRight className="w-4 h-4 text-[#202020] dark:text-[#f5f5f7]" />
          <div>
            <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
              Changer de compte
            </p>
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Se connecter avec un autre compte Round
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40" />
      </button>

      <button
        type="button"
        onClick={onLogout}
        className="w-full py-3 sm:py-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06] flex items-center justify-between text-left text-red-600 dark:text-red-400"
      >
        <div className="flex items-center gap-3">
          <LogOut className="w-4 h-4" />
          <div>
            <p className="text-sm font-semibold">Se déconnecter</p>
            <p className="text-xs text-red-500/70 dark:text-red-400/70">
              Fermer la session sur cet appareil
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-red-400" />
      </button>
    </SurfaceCard>
  );
};
