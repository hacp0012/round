import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronRight,
  Layers,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  EmptyStateCard,
  FilterPills,
  KpiCard,
  LedgerEntryRow,
  SurfaceCard,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { formatMoney } from '../../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    refreshUsers,
    refreshDomainData,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Tableau de bord · Super Administration',
    description:
      'Console de gouvernance globale Round : synthèse des groupes, modération des fiches publiques, décaissements et Grand Livre.',
    canonicalPath: '/admin',
    noIndex: true,
  });

  useEffect(() => {
    if (!isSuperAdmin) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [isSuperAdmin, refreshUsers, refreshDomainData]);

  const [ledgerDir, setLedgerDir] = useState<'all' | 'credit' | 'debit'>('all');

  const pendingSheetsCount = useMemo(
    () =>
      state.sheets.filter(
        (s) => s.visibility === 'public' && s.status === 'pending_approval'
      ).length,
    [state.sheets]
  );

  const pendingWithdrawalsCount = useMemo(
    () => state.withdrawals.filter((w) => w.status === 'pending').length,
    [state.withdrawals]
  );

  const processingWithdrawalsCount = useMemo(
    () => state.withdrawals.filter((w) => w.status === 'processing').length,
    [state.withdrawals]
  );

  const filteredLedger = useMemo(
    () =>
      state.ledger.filter((e) =>
        ledgerDir === 'all' ? true : e.direction === ledgerDir
      ),
    [state.ledger, ledgerDir]
  );

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé au Super Administrateur"
          description="Seul un Super Administrateur peut accéder à la console de gouvernance plateforme."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  const totalUsdCollected = Object.values(state.wallets)
    .filter((w) => w.currency === 'USD')
    .reduce((acc, w) => acc + w.grossCollected, 0);
  const totalCdfCollected = Object.values(state.wallets)
    .filter((w) => w.currency === 'CDF')
    .reduce((acc, w) => acc + w.grossCollected, 0);

  const quickCards = [
    {
      title: 'Groupes',
      subtitle: `${state.groups.length} groupe(s) · Créer, assigner un admin ou supprimer`,
      icon: Layers,
      to: '/admin/groups',
      highlight: false,
    },
    {
      title: 'Fiches publiques',
      subtitle:
        pendingSheetsCount > 0
          ? `${pendingSheetsCount} fiche(s) en attente d’approbation`
          : 'Aucune fiche en attente',
      icon: CheckSquare,
      to: '/admin/moderation',
      highlight: pendingSheetsCount > 0,
    },
    {
      title: 'Décaissements',
      subtitle: `${pendingWithdrawalsCount} demandée(s) · ${processingWithdrawalsCount} en traitement`,
      icon: Wallet,
      to: '/admin/withdrawals',
      highlight: pendingWithdrawalsCount + processingWithdrawalsCount > 0,
    },
    {
      title: 'Utilisateurs',
      subtitle: `${state.users.length} compte(s) inscrit(s) · Rôles globaux & mots de passe`,
      icon: Users,
      to: '/admin/users',
      highlight: false,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Gouvernance Plateforme · Super Administrateur
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Tableau de bord
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          tone="lime"
          label="File prioritaire"
          value={String(
            pendingSheetsCount +
              pendingWithdrawalsCount +
              processingWithdrawalsCount
          )}
          helper={`${pendingSheetsCount} fiche(s) · ${pendingWithdrawalsCount + processingWithdrawalsCount} retrait(s)`}
        />
        <KpiCard
          tone="white"
          label="Volume USD"
          value={formatMoney(totalUsdCollected, 'USD')}
          helper="Encaissements bruts cumulés"
        />
        <KpiCard
          tone="white"
          label="Volume CDF"
          value={formatMoney(totalCdfCollected, 'CDF')}
          helper="Portefeuilles CDF séparés"
        />
        <KpiCard
          tone="dark"
          label="Écosystème"
          value={`${state.groups.length} gr.`}
          helper={`${state.users.length} utilisateur(s) inscrit(s)`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {quickCards.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => navigate(item.to)}
              className="rounded-[22px] bg-white dark:bg-[#1c1c1f] p-4 flex items-center justify-between gap-3 text-left hover:bg-[#f7f8fa] dark:hover:bg-[#232328] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    item.highlight
                      ? 'bg-[#c9f158] text-[#202020]'
                      : 'bg-[#f2f3f5] dark:bg-[#252529] text-[#202020] dark:text-[#f5f5f7]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#202020]/40 dark:text-[#f5f5f7]/40 shrink-0" />
            </button>
          );
        })}
      </div>

      <SurfaceCard tone="white" padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
              Grand Livre immuable (Ledger)
            </h2>
            <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Traçabilité append-only de chaque crédit net et décaissement
              validé
            </p>
          </div>
          <FilterPills
            size="sm"
            inactiveTone="canvas"
            value={ledgerDir}
            onChange={setLedgerDir}
            options={[
              { id: 'all', label: 'Tout' },
              { id: 'credit', label: 'Entrées' },
              { id: 'debit', label: 'Sorties' },
            ]}
          />
        </div>

        {filteredLedger.length === 0 ? (
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-6 text-center">
            Aucune écriture comptable enregistrée pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {filteredLedger.map((entry) => (
              <LedgerEntryRow
                key={entry.id}
                entry={entry}
                sheetTitle={
                  state.sheets.find((s) => s.id === entry.sheetId)?.title
                }
                showFees
              />
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
};
