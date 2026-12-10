import React, { useEffect, useState } from 'react';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { ActionButton, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Contribution } from '../../types/round';
import { formatMoney } from '../../utils/format';

export const PaymentCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser, processPaymentCallback, verifyPayment } = useRound();

  usePageSeo({
    title: 'Confirmation de paiement · Round',
    description:
      'Vérification sécurisée de votre transaction MaishaPay sur Round.',
    canonicalPath: '/payment/callback',
    noIndex: true,
  });

  // Lecture tolérante : supporte à la fois les paramètres après `#` (HashRouter)
  // ET avant `#` (`window.location.search`, si MaishaPay reconstruit l'URL côté serveur).
  const windowParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const readParam = (key: string): string =>
    searchParams.get(key) || windowParams.get(key) || '';

  const txRef =
    readParam('transactionRefId') ||
    readParam('transactionReference') ||
    readParam('tx_ref');
  const statusParam = readParam('status');
  const operatorRefId = readParam('operatorRefId');
  const descriptionParam = readParam('description');

  const [loading, setLoading] = useState(true);
  const [outcome, setOutcome] = useState<'pending' | 'completed' | 'failed'>(
    'pending'
  );
  const [contribution, setContribution] = useState<Contribution | null>(null);
  const [message, setMessage] = useState<string>(
    'Vérification de votre paiement auprès de MaishaPay...'
  );

  const runVerification = async () => {
    if (!txRef) {
      setOutcome('failed');
      setMessage('Référence de transaction introuvable dans l’URL de retour.');
      setLoading(false);
      return;
    }

    setLoading(true);
    if (statusParam) {
      const cbRes = await processPaymentCallback({
        transactionRefId: txRef,
        status: statusParam,
        operatorRefId: operatorRefId || undefined,
        description: descriptionParam || undefined,
      });
      if (cbRes.ok && cbRes.data) {
        setContribution(cbRes.data.contribution);
        setOutcome(cbRes.data.outcome);
        setMessage(
          cbRes.data.outcome === 'completed'
            ? 'Paiement confirmé ! Merci pour votre contribution.'
            : cbRes.data.outcome === 'failed'
              ? cbRes.data.message || 'Le paiement n’a pas abouti.'
              : cbRes.data.message || 'Transaction en attente de confirmation.'
        );
        setLoading(false);
        return;
      }
    }

    const verRes = await verifyPayment(txRef);
    if (verRes.ok && verRes.data) {
      setContribution(verRes.data.contribution);
      setOutcome(verRes.data.outcome);
      setMessage(
        verRes.data.message ||
          (verRes.data.outcome === 'completed'
            ? 'Paiement confirmé ! La cagnotte a été créditée.'
            : 'Vérification effectuée.')
      );
    } else {
      setOutcome('failed');
      setMessage(verRes.error ?? 'Impossible de confirmer cette transaction.');
    }
    setLoading(false);
  };

  useEffect(() => {
    void runVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txRef]);

  return (
    <div className="w-full max-w-md mx-auto">
      <SurfaceCard tone="white" padding="lg" className="text-center space-y-5">
        <div
          className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${
            loading
              ? 'bg-[#f2f3f5] dark:bg-[#252529]'
              : outcome === 'completed'
                ? 'bg-[#c9f158] text-[#202020]'
                : outcome === 'failed'
                  ? 'bg-[#fef2f2] text-[#dc2626] dark:bg-red-500/15 dark:text-red-400'
                  : 'bg-[#f2f3f5] dark:bg-[#252529] text-[#202020] dark:text-[#f5f5f7]'
          }`}
        >
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin text-[#202020] dark:text-[#c9f158]" />
          ) : outcome === 'completed' ? (
            <Check className="w-7 h-7" />
          ) : outcome === 'failed' ? (
            <X className="w-7 h-7" />
          ) : (
            <RefreshCw className="w-6 h-6" />
          )}
        </div>

        <div>
          <h1 className="text-xl font-bold text-[#202020] dark:text-[#f5f5f7]">
            {loading
              ? 'Vérification en cours'
              : outcome === 'completed'
                ? 'Paiement confirmé'
                : outcome === 'failed'
                  ? 'Paiement non abouti'
                  : 'Paiement en attente'}
          </h1>
          {contribution && (
            <div className="mt-2">
              <p className="text-2xl font-bold tabular-nums text-[#202020] dark:text-[#c9f158]">
                {formatMoney(
                  contribution.currency === 'USD'
                    ? Math.round(
                        (contribution.amount + contribution.feeAmount) * 100
                      ) / 100
                    : Math.round(contribution.amount + contribution.feeAmount),
                  contribution.currency
                )}
              </p>
              <p className="text-[11px] text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-0.5 tabular-nums">
                {formatMoney(contribution.amount, contribution.currency)}{' '}
                crédités à la cagnotte +{' '}
                {formatMoney(contribution.feeAmount, contribution.currency)} de
                frais
              </p>
            </div>
          )}
          {txRef && (
            <p className="text-xs font-semibold text-[#202020]/50 dark:text-[#f5f5f7]/55 mt-1 tabular-nums">
              Référence : {txRef}
            </p>
          )}
          <p className="text-xs text-[#202020]/65 dark:text-[#f5f5f7]/65 mt-3 leading-relaxed">
            {message}
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          {!loading && outcome === 'pending' && (
            <ActionButton
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => void runVerification()}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Actualiser le statut</span>
            </ActionButton>
          )}

          <ActionButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => {
              if (typeof window !== 'undefined' && window.location.search) {
                window.history.replaceState(
                  null,
                  '',
                  `${window.location.pathname}${window.location.hash}`
                );
              }
              navigate(currentUser ? '/member' : '/public', { replace: true });
            }}
          >
            {currentUser ? 'Retour à mon Espace Membre' : 'Retour aux cagnottes'}
          </ActionButton>
        </div>
      </SurfaceCard>
    </div>
  );
};
