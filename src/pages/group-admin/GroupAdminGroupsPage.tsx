import React, { useEffect } from 'react';
import { Briefcase, FileSpreadsheet, Users, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  CardsSkeletonGrid,
  EmptyStateCard,
  KpiCard,
  RoundVisualCard,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { formatMoney } from '../../utils/format';

export const GroupAdminGroupsPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    managedGroups,
    isDomainLoading,
    refreshUsers,
    refreshDomainData,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Mes groupes administrés · Admin de Groupe',
    description:
      'Consultez et administrez uniquement les groupes dont vous êtes l’administrateur principal sur Round.',
    canonicalPath: '/group-admin',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          title="Connexion requise"
          description="Connectez-vous pour accéder à votre espace d’administration de groupes."
          actionLabel="Se connecter"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  if (managedGroups.length === 0 && !isDomainLoading) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<Briefcase className="w-8 h-8" />}
          title="Aucun groupe sous votre administration"
          description={
            isSuperAdmin
              ? 'Aucun groupe ne vous est actuellement assigné comme administrateur principal. Créez ou assignez un groupe depuis l’espace Administration.'
              : 'L’espace Administrateur de Groupe est contextuel : il s’active dès que le Super Administrateur vous désigne comme administrateur principal d’au moins un groupe.'
          }
          actionLabel={
            isSuperAdmin
              ? 'Gérer les groupes (Admin)'
              : 'Retour à l’Espace Membre'
          }
          onAction={() => navigate(isSuperAdmin ? '/admin/groups' : '/member')}
        />
      </div>
    );
  }

  const managedIds = new Set(managedGroups.map((g) => g.id));
  const managedSheets = state.sheets.filter((s) => managedIds.has(s.groupId));
  const totalUsd = managedSheets
    .filter((s) => s.currency === 'USD')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.grossCollected ?? 0), 0);
  const totalCdf = managedSheets
    .filter((s) => s.currency === 'CDF')
    .reduce((acc, s) => acc + (state.wallets[s.id]?.grossCollected ?? 0), 0);

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Espace contextuel · Administrateur de Groupe
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            Mes groupes administrés
          </h1>
          <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
            Sélectionnez un groupe pour modifier ses informations, inviter des
            membres, gérer ses fiches ou demander un décaissement.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ActionButton
            variant="white"
            size="md"
            onClick={() => navigate('/group-admin/sheets')}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Fiches ({managedSheets.length})</span>
          </ActionButton>
          <ActionButton
            variant="primary"
            size="md"
            onClick={() => navigate('/group-admin/withdrawals')}
          >
            <Wallet className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
            <span>Trésorerie & Retraits</span>
          </ActionButton>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <KpiCard
          tone="lime"
          label="Groupes administrés"
          value={String(managedGroups.length)}
          helper={`${managedSheets.length} fiche(s) de cotisation`}
        />
        <KpiCard
          tone="white"
          label="Total collecté USD"
          value={formatMoney(totalUsd, 'USD')}
          helper="Cumul brut de vos groupes"
        />
        <KpiCard
          tone="dark"
          label="Total collecté CDF"
          value={formatMoney(totalCdf, 'CDF')}
          helper="Portefeuilles CDF séparés"
        />
      </div>

      {isDomainLoading && managedGroups.length === 0 ? (
        <CardsSkeletonGrid count={2} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {managedGroups.map((grp) => {
            const actCount = state.groupMembers.filter(
              (m) => m.groupId === grp.id && m.status === 'active'
            ).length;
            const invCount = state.groupMembers.filter(
              (m) => m.groupId === grp.id && m.status === 'invited'
            ).length;
            const grpSheetsCount = state.sheets.filter(
              (s) => s.groupId === grp.id
            ).length;

            return (
              <RoundVisualCard
                key={grp.id}
                variant={grp.theme ?? 'lime'}
                logoUrl={grp.logoUrl}
                title={grp.name}
                subtitle={`${actCount} membre${actCount > 1 ? 's' : ''} actif${actCount > 1 ? 's' : ''} · ${invCount} invitation${invCount > 1 ? 's' : ''}`}
                bottomMeta={`${grpSheetsCount} fiche${grpSheetsCount > 1 ? 's' : ''} · ${
                  grp.description
                    ? grp.description.slice(0, 36) +
                      (grp.description.length > 36 ? '…' : '')
                    : 'Cliquez pour configurer'
                }`}
                actionLabel="Administrer"
                onAction={() => navigate(`/group-admin/groups/${grp.id}`)}
              />
            );
          })}
        </div>
      )}

      <div className="rounded-[20px] bg-white dark:bg-[#1c1c1f] p-4 flex items-center gap-3 text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
        <Users className="w-4 h-4 shrink-0 text-[#202020]/50 dark:text-[#c9f158]" />
        <span>
          Pour consulter les groupes dont vous êtes simple membre et vos
          cotisations personnelles, basculez vers l’<strong>Espace Membre</strong>.
        </span>
      </div>
    </div>
  );
};
