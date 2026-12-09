import React, { useMemo, useState } from 'react';
import { Receipt } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  EmptyStateCard,
  FilterPills,
  ReceiptModal,
  SearchInput,
  ToastBanner,
  TransactionDayGroup,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Contribution, Currency } from '../../types/round';

export const MemberActivityPage: React.FC = () => {
  const { state, currentUser, verifyPayment } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Transactions & Reçus · Espace Membre',
    description:
      'Retrouvez l’historique de vos cotisations Mobile Money et téléchargez vos reçus certifiés Round.',
    canonicalPath: '/member/activity',
    noIndex: true,
  });

  const [activitySearch, setActivitySearch] = useState('');
  const [activityCurrency, setActivityCurrency] = useState<'ALL' | Currency>(
    'ALL'
  );
  const [selectedReceipt, setSelectedReceipt] = useState<Contribution | null>(
    null
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const getSheetTitle = (sheetId: string) =>
    state.sheets.find((s) => s.id === sheetId)?.title ?? 'Cotisation';

  const myContributions = useMemo(
    () =>
      currentUser
        ? state.contributions.filter((c) => c.userId === currentUser.id)
        : [],
    [state.contributions, currentUser]
  );

  const filteredContribs = useMemo(() => {
    return myContributions.filter((c) => {
      if (activityCurrency !== 'ALL' && c.currency !== activityCurrency) {
        return false;
      }
      if (activitySearch.trim()) {
        const q = activitySearch.trim().toLowerCase();
        const title = getSheetTitle(c.sheetId).toLowerCase();
        return (
          title.includes(q) ||
          c.txRef.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [myContributions, activityCurrency, activitySearch, state.sheets]);

  const groupedContribs = useMemo(() => {
    const map = new Map<string, Contribution[]>();
    for (const c of filteredContribs) {
      const key = new Date(c.paidAt).toISOString().slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(c);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredContribs]);

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          title="Connexion requise"
          description="Connectez-vous pour consulter votre historique de transactions."
          actionLabel="Se connecter"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Espace Membre · Historique certifié
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            Transactions
          </h1>
        </div>
        <SearchInput
          value={activitySearch}
          onChange={setActivitySearch}
          placeholder="Rechercher par fiche ou référence..."
          className="sm:w-72"
        />
      </div>

      <FilterPills
        value={activityCurrency}
        onChange={setActivityCurrency}
        options={[
          { id: 'ALL', label: 'Toutes devises' },
          { id: 'USD', label: 'USD ($)' },
          { id: 'CDF', label: 'CDF (FC)' },
        ]}
      />

      {groupedContribs.length === 0 ? (
        <EmptyStateCard
          icon={<Receipt className="w-8 h-8" />}
          title="Aucune transaction trouvée"
          description="Vos paiements Mobile Money confirmés ou en attente apparaîtront ici."
        />
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {groupedContribs.map(([dayKey, items]) => (
            <TransactionDayGroup
              key={dayKey}
              items={items}
              getSheetTitle={getSheetTitle}
              onSelect={setSelectedReceipt}
            />
          ))}
        </div>
      )}

      <ReceiptModal
        receipt={selectedReceipt}
        sheetTitle={
          selectedReceipt ? getSheetTitle(selectedReceipt.sheetId) : ''
        }
        onClose={() => setSelectedReceipt(null)}
        onVerifyPending={(txRef) => {
          void (async () => {
            const res = await verifyPayment(txRef);
            if (!res.ok || !res.data) {
              showToast(res.error ?? 'Impossible de vérifier ce paiement.');
              return;
            }
            setSelectedReceipt(res.data.contribution);
            showToast(
              res.data.message ??
                (res.data.outcome === 'completed'
                  ? 'Paiement confirmé par MaishaPay !'
                  : 'Statut mis à jour.')
            );
          })();
        }}
      />
    </div>
  );
};
