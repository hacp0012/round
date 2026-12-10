import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  ConfirmDialogState,
  ConfirmModal,
  EmptyStateCard,
  ProfileInfoCard,
  SettingsCard,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { AppSpace } from '../../types/round';

export const MemberProfilePage: React.FC = () => {
  const {
    currentUser,
    isSuperAdmin,
    isGroupAdmin,
    pushSupported,
    pushPermission,
    pushEnabled,
    pushBusy,
    enablePush,
    disablePush,
    refreshUsers,
    updateProfile,
    updateUserPreferences,
    uploadAvatar,
    changePassword,
    logout,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Mon profil & Paramètres · Espace Membre',
    description:
      'Mettez à jour vos coordonnées personnelles, votre mot de passe, vos notifications Push et vos préférences sur Round.',
    canonicalPath: '/member/profile',
    noIndex: true,
  });

  useEffect(() => {
    if (currentUser) {
      void refreshUsers();
    }
  }, [currentUser?.id, refreshUsers]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          title="Connexion requise"
          description="Connectez-vous pour accéder à votre profil et vos paramètres."
          actionLabel="Se connecter"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  const handleSwitchSpace = (space: AppSpace) => {
    if (space === 'admin') navigate('/admin');
    else if (space === 'group-admin') navigate('/group-admin');
    else if (space === 'public') navigate('/public');
    else navigate('/member');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdBusy) return;
    setPwdError(null);

    if (!currentPwd.trim()) {
      setPwdError('Veuillez saisir votre mot de passe actuel.');
      return;
    }
    if (newPwd.trim().length < 6) {
      setPwdError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }

    setPwdBusy(true);
    const res = await changePassword(currentPwd, newPwd);
    setPwdBusy(false);

    if (!res.ok) {
      setPwdError(res.error ?? 'Impossible de modifier le mot de passe.');
      return;
    }

    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdOpen(false);
    showToast('Mot de passe mis à jour avec succès sur Zenbase.');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-3.5 sm:space-y-5 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <ProfileInfoCard
        user={currentUser}
        roleLabel={
          isSuperAdmin
            ? isGroupAdmin
              ? 'Super Administrateur · Admin de groupe'
              : 'Super Administrateur'
            : isGroupAdmin
              ? 'Membre Round · Admin de groupe'
              : 'Membre Round'
        }
        onSave={async (patch) => {
          const res = await updateProfile(patch);
          if (!res.ok) {
            showToast(res.error ?? 'Erreur de mise à jour.');
            return false;
          }
          showToast(
            res.queuedOffline
              ? 'Profil enregistré hors-ligne (synchronisation automatique au retour en ligne).'
              : 'Profil mis à jour sur Zenbase.'
          );
          return true;
        }}
        onUploadAvatar={async (compressedFile) => {
          const res = await uploadAvatar(compressedFile);
          if (!res.ok) {
            showToast(
              res.error ?? 'Impossible de mettre à jour la photo de profil.'
            );
            return false;
          }
          showToast('Photo de profil optimisée et enregistrée.');
          return true;
        }}
      />

      {/* Sécurité & Changement de mot de passe */}
      <SurfaceCard tone="white" padding="md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] flex items-center justify-center text-[#202020] dark:text-[#c9f158] shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                Sécurité & Mot de passe
              </h2>
              <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55">
                Modifiez votre mot de passe à tout moment
              </p>
            </div>
          </div>

          {!pwdOpen && (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setPwdError(null);
                setPwdOpen(true);
              }}
            >
              Changer
            </ActionButton>
          )}
        </div>

        {pwdOpen && (
          <form
            onSubmit={(e) => void handleChangePassword(e)}
            className="space-y-3 mt-4 pt-3.5 border-t border-[#f2f3f5] dark:border-white/[0.06]"
          >
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label
                htmlFor="profile-current-password"
                className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block"
              >
                Mot de passe actuel
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="profile-current-password"
                  name="current-password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={
                    showPwd
                      ? 'Masquer les mots de passe'
                      : 'Afficher les mots de passe'
                  }
                  className="p-1 text-[#202020]/50 dark:text-[#f5f5f7]/50 hover:text-[#202020] dark:hover:text-[#f5f5f7]"
                >
                  {showPwd ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label
                htmlFor="profile-new-password"
                className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block"
              >
                Nouveau mot de passe (min. 6 caractères)
              </label>
              <input
                id="profile-new-password"
                name="new-password"
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Minimum 6 caractères"
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>

            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label
                htmlFor="profile-confirm-password"
                className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block"
              >
                Confirmer le nouveau mot de passe
              </label>
              <input
                id="profile-confirm-password"
                name="confirm-password"
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Répétez le nouveau mot de passe"
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>

            {pwdError && (
              <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
                {pwdError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <ActionButton
                variant="secondary"
                size="md"
                disabled={pwdBusy}
                onClick={() => {
                  setPwdOpen(false);
                  setPwdError(null);
                  setCurrentPwd('');
                  setNewPwd('');
                  setConfirmPwd('');
                }}
              >
                Annuler
              </ActionButton>
              <ActionButton
                type="submit"
                variant="primary"
                size="md"
                loading={pwdBusy}
              >
                <ShieldCheck className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
                <span>Mettre à jour</span>
              </ActionButton>
            </div>
          </form>
        )}
      </SurfaceCard>

      <SettingsCard
        isGroupAdmin={isGroupAdmin}
        isSuperAdmin={isSuperAdmin}
        notifInvites={currentUser.notifInvites ?? true}
        hideAmounts={currentUser.hideAmounts ?? false}
        pushSupported={pushSupported}
        pushEnabled={pushEnabled}
        pushBlocked={pushPermission === 'denied'}
        pushBusy={pushBusy}
        onTogglePush={async (next) => {
          if (next) {
            const res = await enablePush();
            showToast(
              res.ok
                ? 'Notifications Push activées sur cet appareil (fiches de vos groupes, cagnottes publiques et invitations).'
                : (res.error ?? 'Impossible d’activer les notifications Push.')
            );
          } else {
            await disablePush();
            showToast('Notifications Push désactivées sur cet appareil.');
          }
        }}
        onToggleNotif={async (next) => {
          const res = await updateUserPreferences({ notifInvites: next });
          if (!res.ok) {
            showToast(
              res.error ?? 'Impossible de sauvegarder cette préférence.'
            );
          } else if (res.queuedOffline) {
            showToast('Préférence enregistrée hors-ligne.');
          }
        }}
        onToggleHide={async (next) => {
          const res = await updateUserPreferences({ hideAmounts: next });
          if (!res.ok) {
            showToast(
              res.error ?? 'Impossible de sauvegarder cette préférence.'
            );
          } else if (res.queuedOffline) {
            showToast('Préférence enregistrée hors-ligne.');
          }
        }}
        onSwitchSpace={handleSwitchSpace}
        onOpenAuth={() => navigate('/login')}
        onLogout={() => {
          setConfirmDialog({
            title: 'Se déconnecter de Round ?',
            description:
              'Votre session sur cet appareil sera fermée. Vous devrez saisir vos identifiants pour vous reconnecter.',
            confirmLabel: 'Se déconnecter',
            tone: 'danger',
            onConfirm: async () => {
              await logout();
              navigate('/public', { replace: true });
            },
          });
        }}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
