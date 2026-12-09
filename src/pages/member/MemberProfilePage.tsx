import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ConfirmDialogState,
  ConfirmModal,
  EmptyStateCard,
  ProfileInfoCard,
  SettingsCard,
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
    refreshUsers,
    updateProfile,
    updateUserPreferences,
    uploadAvatar,
    logout,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Mon profil & Paramètres · Espace Membre',
    description:
      'Mettez à jour vos coordonnées personnelles, votre photo de profil et vos préférences sur Round.',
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

      <SettingsCard
        isGroupAdmin={isGroupAdmin}
        isSuperAdmin={isSuperAdmin}
        notifInvites={currentUser.notifInvites ?? true}
        hideAmounts={currentUser.hideAmounts ?? false}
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
