import React, { useEffect, useMemo, useState } from 'react';
import { HeartHandshake, Info, Mail } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import {
  EmptyStateCard,
  FilterPills,
  PublicActivityRow,
  PublicHeroBanner,
  PublicSheetCard,
  SearchInput,
  SheetDetailModal,
  SurfaceCard,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet, Currency } from '../../types/round';
import { isExpired } from '../../utils/format';

interface PublicHomePageProps {
  onContribute: (sheet: ContributionSheet) => void;
}

export const PublicHomePage: React.FC<PublicHomePageProps> = ({
  onContribute,
}) => {
  const { state, currentUser, isSuperAdmin, refreshDomainData } = useRound();
  const navigate = useNavigate();
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | Currency>('ALL');
  const [query, setQuery] = useState('');
  const [selectedSheet, setSelectedSheet] = useState<ContributionSheet | null>(
    null
  );

  useEffect(() => {
    void refreshDomainData();
  }, [refreshDomainData]);

  usePageSeo({
    title: 'Cagnottes publiques',
    description:
      'Découvrez et soutenez les 7 dernières cagnottes publiques validées sur Round par Mobile Money (M-Pesa, Airtel Money, Orange Money), avec option anonyme.',
    canonicalPath: '/public',
  });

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
      )
      .slice(0, 7);
  }, [state.sheets, state.groups, currencyFilter, query]);

  const totalUsdCollected = useMemo(
    () =>
      publicSheets
        .filter((s) => s.currency === 'USD')
        .reduce((acc, s) => acc + (state.wallets[s.id]?.grossCollected ?? 0), 0),
    [publicSheets, state.wallets]
  );

  const totalCdfCollected = useMemo(
    () =>
      publicSheets
        .filter((s) => s.currency === 'CDF')
        .reduce((acc, s) => acc + (state.wallets[s.id]?.grossCollected ?? 0), 0),
    [publicSheets, state.wallets]
  );

  const recentPublicContribs = useMemo(() => {
    const publicIds = new Set(publicSheets.map((s) => s.id));
    return state.contributions
      .filter((c) => publicIds.has(c.sheetId) && c.paymentStatus === 'completed')
      .slice(0, 5);
  }, [state.contributions, publicSheets]);

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <PublicHeroBanner
        isAuthenticated={Boolean(currentUser)}
        activeCount={publicSheets.length}
        totalUsdCollected={totalUsdCollected}
        totalCdfCollected={totalCdfCollected}
        onPrimaryAction={() =>
          navigate(
            currentUser ? (isSuperAdmin ? '/admin' : '/member') : '/login'
          )
        }
      />

      <div
        id="cagnottes-ouvertes"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <FilterPills
          value={currencyFilter}
          onChange={setCurrencyFilter}
          options={[
            { id: 'ALL', label: 'Toutes les devises' },
            { id: 'USD', label: 'Cagnottes USD' },
            { id: 'CDF', label: 'Cagnottes CDF' },
          ]}
        />

        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Rechercher une cagnotte ou un groupe..."
          className="sm:w-72"
        />
      </div>

      {publicSheets.length === 0 ? (
        <EmptyStateCard
          icon={<HeartHandshake className="w-8 h-8" />}
          title="Aucune cagnotte publique disponible"
          description="Les 7 dernières cagnottes publiques approuvées apparaîtront ici dès leur publication."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {publicSheets.map((sheet) => {
            const grpName =
              sheet.groupName ||
              state.groups.find((g) => g.id === sheet.groupId)?.name;
            return (
              <PublicSheetCard
                key={sheet.id}
                sheet={sheet}
                groupName={grpName}
                collected={state.wallets[sheet.id]?.grossCollected ?? 0}
                contribCount={
                  state.contributions.filter(
                    (c) =>
                      c.sheetId === sheet.id && c.paymentStatus === 'completed'
                  ).length
                }
                creator={state.users.find((u) => u.id === sheet.creatorId)}
                onSelect={setSelectedSheet}
                onContribute={onContribute}
              />
            );
          })}
        </div>
      )}

      {recentPublicContribs.length > 0 && (
        <SurfaceCard tone="white" padding="md">
          <div className="flex items-center justify-between mb-2.5 sm:mb-4">
            <h3 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
              Derniers soutiens publics
            </h3>
            <span className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Temps réel
            </span>
          </div>
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {recentPublicContribs.map((c) => (
              <PublicActivityRow
                key={c.id}
                contribution={c}
                sheetTitle={state.sheets.find((s) => s.id === c.sheetId)?.title}
              />
            ))}
          </div>
        </SurfaceCard>
      )}

      <footer className="rounded-[24px] bg-white dark:bg-[#1c1c1f] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#202020] dark:bg-[#252529] text-[#c9f158] font-bold text-sm flex items-center justify-center shrink-0">
            R.
          </span>
          <div>
            <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7]">
              Round · Cotisations participatives
            </p>
            <p className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Transparence totale et paiements Mobile Money certifiés
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/about"
            className="h-9 px-3.5 rounded-full bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5 transition-colors"
          >
            <Info className="w-3.5 h-3.5" />
            <span>À propos</span>
          </Link>
          <Link
            to="/contact"
            className="h-9 px-3.5 rounded-full bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5 transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contact</span>
          </Link>
        </div>
      </footer>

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
