import React, { useEffect, useMemo, useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import {
  CardsSkeletonGrid,
  EmptyStateCard,
  FilterPills,
  PublicSheetCard,
  SearchInput,
  SheetDetailModal,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet, Currency } from '../../types/round';
import { isExpired } from '../../utils/format';

interface MemberCagnottesPageProps {
  onContribute: (sheet: ContributionSheet) => void;
}

export const MemberCagnottesPage: React.FC<MemberCagnottesPageProps> = ({
  onContribute,
}) => {
  const { state, isDomainLoading, refreshDomainData } = useRound();
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | Currency>('ALL');
  const [query, setQuery] = useState('');
  const [selectedSheet, setSelectedSheet] = useState<ContributionSheet | null>(
    null
  );

  usePageSeo({
    title: 'Cagnottes publiques · Espace Membre',
    description:
      'Découvrez et soutenez les cagnottes publiques actives directement depuis votre Espace Membre Round.',
    noIndex: true,
  });

  useEffect(() => {
    void refreshDomainData();
  }, [refreshDomainData]);

  const publicSheets = useMemo(() => {
    return state.sheets
      .filter((s) => {
        if (s.visibility !== 'public') return false;
        if (s.status !== 'active') return false;
        if (isExpired(s.expiresAt)) return false;
        if (currencyFilter !== 'ALL' && s.currency !== currencyFilter) {
          return false;
        }
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const grpName =
            s.groupName ||
            state.groups.find((g) => g.id === s.groupId)?.name ||
            '';
          return (
            s.title.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            grpName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [state.sheets, state.groups, currencyFilter, query]);

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Espace Membre · Collectes ouvertes
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Cagnottes publiques
        </h1>
        <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
          Soutenez des projets portés par des groupes vérifiés sur Round,
          nominativement ou anonymement.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <FilterPills
          value={currencyFilter}
          onChange={setCurrencyFilter}
          options={[
            { id: 'ALL', label: 'Toutes devises' },
            { id: 'USD', label: 'USD ($)' },
            { id: 'CDF', label: 'CDF (FC)' },
          ]}
        />
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Rechercher une cagnotte ou un groupe..."
          className="sm:w-72"
        />
      </div>

      {isDomainLoading && publicSheets.length === 0 ? (
        <CardsSkeletonGrid count={4} />
      ) : publicSheets.length === 0 ? (
        <EmptyStateCard
          icon={<HeartHandshake className="w-8 h-8" />}
          title="Aucune cagnotte publique disponible"
          description="Les cagnottes publiques approuvées par le Super Administrateur apparaîtront ici."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {publicSheets.map((sheet) => {
            const wallet = state.wallets[sheet.id];
            const collected = wallet?.grossCollected ?? 0;
            const contribCount = state.contributions.filter(
              (c) => c.sheetId === sheet.id && c.paymentStatus === 'completed'
            ).length;
            const creator = state.users.find((u) => u.id === sheet.creatorId);
            const grpName =
              sheet.groupName ||
              state.groups.find((g) => g.id === sheet.groupId)?.name;
            return (
              <PublicSheetCard
                key={sheet.id}
                sheet={sheet}
                groupName={grpName}
                collected={collected}
                contribCount={contribCount}
                creator={creator}
                onSelect={setSelectedSheet}
                onContribute={onContribute}
              />
            );
          })}
        </div>
      )}

      <SheetDetailModal
        sheet={selectedSheet}
        groupName={
          selectedSheet
            ? selectedSheet.groupName ||
              state.groups.find((g) => g.id === selectedSheet.groupId)?.name
            : undefined
        }
        creator={
          selectedSheet
            ? state.users.find((u) => u.id === selectedSheet.creatorId)
            : undefined
        }
        collected={
          selectedSheet
            ? (state.wallets[selectedSheet.id]?.grossCollected ?? 0)
            : 0
        }
        contribCount={
          selectedSheet
            ? state.contributions.filter(
                (c) =>
                  c.sheetId === selectedSheet.id &&
                  c.paymentStatus === 'completed'
              ).length
            : 0
        }
        onClose={() => setSelectedSheet(null)}
        onContribute={onContribute}
      />
    </div>
  );
};
