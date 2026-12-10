import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  AdminUserRow,
  BottomSheetModal,
  ConfirmDialogState,
  ConfirmModal,
  EmptyStateCard,
  FilterPills,
  KpiCard,
  SearchInput,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { User, UserRole, UserStatus } from '../../types/round';

const PAGE_SIZE = 25;

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  let out = '';
  for (let i = 0; i < 10; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const AdminUsersPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    refreshUsers,
    refreshDomainData,
    updateUserRole,
    toggleUserStatus,
    adminResetUserPassword,
    adminUpdateUserEmail,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Utilisateurs · Super Administration',
    description:
      'Gérez les comptes inscrits, attribuez les rôles globaux (Membre / Super Admin) et réinitialisez les mots de passe sur Round.',
    canonicalPath: '/admin/users',
    noIndex: true,
  });

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetMode, setResetMode] = useState<'direct' | 'email'>('direct');
  const [newPassword, setNewPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const [emailTarget, setEmailTarget] = useState<User | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    if (isSuperAdmin) {
      void Promise.all([refreshUsers(), refreshDomainData()]);
    }
  }, [isSuperAdmin, refreshUsers, refreshDomainData]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const managedCountByUserId = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of state.groupMembers) {
      if (m.status === 'active' && m.role === 'group_admin') {
        map.set(m.userId, (map.get(m.userId) ?? 0) + 1);
      }
    }
    return map;
  }, [state.groupMembers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.users, search, roleFilter, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedUsers = filteredUsers.slice(startIdx, startIdx + PAGE_SIZE);

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé au Super Administrateur"
          description="Seul le Super Administrateur peut consulter et gérer la liste des utilisateurs."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  const openResetModal = (u: User) => {
    setResetTarget(u);
    setResetMode('direct');
    setNewPassword(generateTempPassword());
    setResetError(null);
    setCopiedPwd(false);
  };

  const openEmailModal = (u: User) => {
    setEmailTarget(u);
    setEmailInput(
      u.email && !u.email.endsWith('@phone.round.app') ? u.email : ''
    );
    setEmailError(null);
  };

  const handleConfirmUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTarget || emailBusy) return;
    setEmailError(null);
    const cleaned = emailInput.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setEmailError('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    setEmailBusy(true);
    const res = await adminUpdateUserEmail(emailTarget.id, cleaned);
    setEmailBusy(false);
    if (!res.ok) {
      setEmailError(res.error ?? 'Impossible de définir cette adresse e-mail.');
      return;
    }
    showToast(
      res.data?.message ??
        `Adresse e-mail de ${emailTarget.name} mise à jour (${cleaned}).`
    );
    setEmailTarget(null);
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetBusy) return;
    setResetError(null);
    if (resetMode === 'direct' && newPassword.trim().length < 6) {
      setResetError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setResetBusy(true);
    const res = await adminResetUserPassword(resetTarget.id, {
      mode: resetMode,
      newPassword: resetMode === 'direct' ? newPassword.trim() : undefined,
    });
    setResetBusy(false);
    if (!res.ok) {
      setResetError(res.error ?? 'Réinitialisation impossible.');
      return;
    }
    showToast(
      res.data?.message ??
        `Mot de passe de ${resetTarget.name} réinitialisé avec succès.`
    );
    setResetTarget(null);
  };

  const handleCopyTempPassword = async () => {
    if (!newPassword) return;
    try {
      await navigator.clipboard.writeText(newPassword);
      setCopiedPwd(true);
      setTimeout(() => setCopiedPwd(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const groupAdminsCount = managedCountByUserId.size;
  const superAdminsCount = state.users.filter(
    (u) => u.role === 'super_admin'
  ).length;
  const suspendedCount = state.users.filter(
    (u) => u.status === 'suspended'
  ).length;

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Gouvernance RBAC · Rôles globaux (Membre / Super Admin)
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Liste des utilisateurs
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          tone="lime"
          label="Total inscrits"
          value={String(state.users.length)}
          helper="Comptes Zenbase Auth"
        />
        <KpiCard
          tone="white"
          label="Admins de groupes"
          value={String(groupAdminsCount)}
          helper="Assignés sur 1..N groupes"
        />
        <KpiCard
          tone="white"
          label="Super Admins"
          value={String(superAdminsCount)}
          helper="Gouvernance plateforme"
        />
        <KpiCard
          tone="dark"
          label="Comptes suspendus"
          value={String(suspendedCount)}
          helper="Accès temporairement bloqué"
        />
      </div>

      <SurfaceCard tone="white" padding="md" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <FilterPills
            size="sm"
            inactiveTone="canvas"
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { id: 'all', label: 'Tous rôles' },
              { id: 'member', label: 'Membres' },
              { id: 'super_admin', label: 'Super Admins' },
            ]}
          />
          <SearchInput
            tone="canvas"
            value={search}
            onChange={setSearch}
            placeholder="Rechercher nom, e-mail, téléphone..."
            className="md:w-72 h-10"
          />
        </div>

        <FilterPills
          size="sm"
          inactiveTone="canvas"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { id: 'all', label: 'Tous statuts' },
            { id: 'active', label: 'Actifs' },
            { id: 'suspended', label: 'Suspendus' },
          ]}
        />

        {paginatedUsers.length === 0 ? (
          <EmptyStateCard
            tone="canvas"
            icon={<Users className="w-7 h-7" />}
            title="Aucun utilisateur trouvé"
            description="Ajustez vos filtres ou votre recherche."
          />
        ) : (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {paginatedUsers.map((u) => (
              <AdminUserRow
                key={u.id}
                user={u}
                isSelf={u.id === currentUser.id}
                managedGroupsCount={managedCountByUserId.get(u.id) ?? 0}
                onRoleChange={async (role) => {
                  const res = await updateUserRole(u.id, role);
                  showToast(
                    res.ok
                      ? res.queuedOffline
                        ? `Rôle de ${u.name} enregistré hors-ligne.`
                        : `Rôle global de ${u.name} mis à jour sur Zenbase.`
                      : (res.error ?? 'Erreur.')
                  );
                }}
                onEditEmail={() => openEmailModal(u)}
                onResetPassword={() => openResetModal(u)}
                onToggleStatus={() => {
                  const suspending = u.status === 'active';
                  setConfirmDialog({
                    title: suspending
                      ? `Suspendre le compte de ${u.name} ?`
                      : `Réactiver le compte de ${u.name} ?`,
                    description: suspending
                      ? 'L’utilisateur ne pourra plus se connecter tant que son compte reste suspendu.'
                      : 'L’utilisateur pourra à nouveau se connecter à son espace Round.',
                    confirmLabel: suspending ? 'Suspendre' : 'Réactiver',
                    tone: suspending ? 'danger' : 'warning',
                    onConfirm: async () => {
                      const res = await toggleUserStatus(u.id);
                      showToast(
                        res.ok
                          ? `Compte de ${u.name} ${
                              suspending ? 'suspendu' : 'réactivé'
                            }.`
                          : (res.error ?? 'Erreur.')
                      );
                    },
                  });
                }}
              />
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-[#f2f3f5] dark:divide-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 tabular-nums">
            {filteredUsers.length === 0
              ? '0 utilisateur'
              : `Affichage ${startIdx + 1}–${Math.min(
                  startIdx + PAGE_SIZE,
                  filteredUsers.length
                )} sur ${filteredUsers.length} utilisateur${
                  filteredUsers.length > 1 ? 's' : ''
                } (${PAGE_SIZE} par page)`}
          </p>

          <div className="flex items-center gap-2">
            <ActionButton
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Précédent</span>
            </ActionButton>
            <span className="text-xs font-bold tabular-nums px-2 text-[#202020] dark:text-[#f5f5f7]">
              Page {safePage} / {totalPages}
            </span>
            <ActionButton
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span>Suivant</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </ActionButton>
          </div>
        </div>
      </SurfaceCard>

      <BottomSheetModal
        open={Boolean(resetTarget)}
        onClose={() => {
          if (!resetBusy) setResetTarget(null);
        }}
        title="Réinitialiser le mot de passe"
        subtitle={resetTarget ? `${resetTarget.name} · ${resetTarget.email}` : ''}
        maxWidthClass="sm:max-w-[440px]"
      >
        {resetTarget && (
          <form onSubmit={handleConfirmResetPassword} className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[16px] bg-[#f2f3f5] dark:bg-[#252529]">
              <button
                type="button"
                onClick={() => {
                  setResetMode('direct');
                  setResetError(null);
                }}
                className={`h-9 rounded-[12px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  resetMode === 'direct'
                    ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                    : 'text-[#202020]/65 dark:text-[#f5f5f7]/65'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Définir un MDP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetMode('email');
                  setResetError(null);
                }}
                className={`h-9 rounded-[12px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  resetMode === 'email'
                    ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                    : 'text-[#202020]/65 dark:text-[#f5f5f7]/65'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Envoyer par e-mail</span>
              </button>
            </div>

            {resetMode === 'direct' ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60 leading-relaxed">
                  Définissez un mot de passe temporaire pour{' '}
                  <strong>{resetTarget.name}</strong>. Les sessions précédentes
                  de cet utilisateur seront immédiatement révoquées.
                </p>
                <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nouveau mot de passe (min. 6 car.)"
                    className="w-full bg-transparent text-sm font-bold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateTempPassword())}
                    title="Générer un mot de passe aléatoire"
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-[#1c1c1f] text-[#202020]/60 dark:text-[#f5f5f7]/60"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyTempPassword()}
                    title="Copier le mot de passe"
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-[#1c1c1f] text-[#202020]/60 dark:text-[#f5f5f7]/60"
                  >
                    {copiedPwd ? (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-[#c9f158]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#202020]/65 dark:text-[#f5f5f7]/65 bg-[#f2f3f5] dark:bg-[#252529] rounded-[16px] p-3.5 leading-relaxed">
                Un e-mail contenant un code de réinitialisation à 6 chiffres
                (valable 15 minutes) sera envoyé directement à{' '}
                <strong className="text-[#202020] dark:text-[#f5f5f7]">
                  {resetTarget.email}
                </strong>
                .
              </p>
            )}

            {resetError && (
              <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
                {resetError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <ActionButton
                variant="secondary"
                size="md"
                disabled={resetBusy}
                onClick={() => setResetTarget(null)}
              >
                Annuler
              </ActionButton>
              <ActionButton
                type="submit"
                variant="primary"
                size="md"
                loading={resetBusy}
              >
                {resetMode === 'direct' ? 'Réinitialiser' : 'Envoyer le code'}
              </ActionButton>
            </div>
          </form>
        )}
      </BottomSheetModal>

      <BottomSheetModal
        open={Boolean(emailTarget)}
        onClose={() => {
          if (!emailBusy) setEmailTarget(null);
        }}
        title="Définir l’adresse e-mail"
        subtitle={
          emailTarget
            ? `${emailTarget.name}${emailTarget.phone ? ` · ${emailTarget.phone}` : ''}`
            : ''
        }
        maxWidthClass="sm:max-w-[440px]"
      >
        {emailTarget && (
          <form
            onSubmit={(e) => void handleConfirmUpdateEmail(e)}
            className="space-y-4"
          >
            <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60 leading-relaxed">
              Définissez ou mettez à jour l’adresse e-mail de{' '}
              <strong className="text-[#202020] dark:text-[#f5f5f7]">
                {emailTarget.name}
              </strong>
              . Elle pourra être utilisée pour la connexion et la récupération
              de mot de passe.
            </p>

            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label
                htmlFor="admin-user-email-input"
                className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block"
              >
                Adresse e-mail
              </label>
              <input
                id="admin-user-email-input"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="utilisateur@exemple.com"
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>

            {emailError && (
              <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
                {emailError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <ActionButton
                variant="secondary"
                size="md"
                disabled={emailBusy}
                onClick={() => setEmailTarget(null)}
              >
                Annuler
              </ActionButton>
              <ActionButton
                type="submit"
                variant="primary"
                size="md"
                loading={emailBusy}
              >
                <Mail className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
                <span>Enregistrer</span>
              </ActionButton>
            </div>
          </form>
        )}
      </BottomSheetModal>

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
