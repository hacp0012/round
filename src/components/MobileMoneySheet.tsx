import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CreditCard,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useRound } from '../context/RoundContext';
import {
  CardBrand,
  Contribution,
  ContributionSheet,
  MobileOperator,
  PaymentMethod,
} from '../types/round';
import {
  computeFee,
  detectOperator,
  formatMoney,
  getOperatorMeta,
} from '../utils/format';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';
import { Dropdown, DropdownOption } from './Dropdown';
import { PhoneInput } from './PhoneInput';
import { StatusBadge } from './StatusBadge';
import { ToggleSwitch } from './ToggleSwitch';

interface MobileMoneySheetProps {
  sheet: ContributionSheet | null;
  onClose: () => void;
}

const OPERATORS: MobileOperator[] = ['mpesa', 'airtel', 'orange'];
const CARD_BRANDS: CardBrand[] = ['visa', 'mastercard'];

export const MobileMoneySheet: React.FC<MobileMoneySheetProps> = ({
  sheet,
  onClose,
}) => {
  const {
    currentUser,
    gatewayConfig,
    initiatePayment,
    initiateCardPayment,
    verifyPayment,
  } = useRound();

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('mobile_money');
  const [amountStr, setAmountStr] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedOp, setSelectedOp] = useState<MobileOperator>('mpesa');
  const [cardBrand, setCardBrand] = useState<CardBrand>('visa');
  const [contributorName, setContributorName] = useState('');
  const [cardFirstname, setCardFirstname] = useState('');
  const [cardLastname, setCardLastname] = useState('');
  const [cardEmail, setCardEmail] = useState('');
  const [cardCity, setCardCity] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingTx, setPendingTx] = useState<Contribution | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [txOutcome, setTxOutcome] = useState<'pending' | 'completed' | 'failed'>(
    'pending'
  );

  useEffect(() => {
    if (!sheet) return;
    setPaymentMethod('mobile_money');
    setError(null);
    setPendingTx(null);
    setCheckoutUrl(null);
    setStatusMessage(null);
    setTxOutcome('pending');
    setSubmitting(false);
    setVerifying(false);
    setIsAnonymous(false);

    const fullName = currentUser?.name ?? '';
    setContributorName(fullName);
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    setCardFirstname(parts[0] ?? '');
    setCardLastname(parts.slice(1).join(' '));
    setCardEmail(currentUser?.email ?? '');
    setCardCity(currentUser?.address ?? '');

    const defaultPhone = currentUser?.phone ?? '+243 81 000 0000';
    setPhone(defaultPhone);
    const detected = detectOperator(defaultPhone);
    if (detected) setSelectedOp(detected);

    if (
      sheet.visibility === 'private' &&
      sheet.amountType === 'fixed' &&
      sheet.fixedAmount
    ) {
      setAmountStr(String(sheet.fixedAmount));
    } else {
      setAmountStr(sheet.currency === 'USD' ? '25' : '50000');
    }
  }, [sheet, currentUser]);

  const handleVerifyStatus = useCallback(
    async (txRef: string, silent = false) => {
      if (!silent) setVerifying(true);
      setError(null);
      const res = await verifyPayment(txRef);
      if (!silent) setVerifying(false);

      if (!res.ok || !res.data) {
        if (!silent) {
          setError(res.error ?? 'Impossible de vérifier le paiement.');
        }
        return;
      }

      setPendingTx(res.data.contribution);
      setTxOutcome(res.data.outcome);
      if (res.data.message) {
        setStatusMessage(res.data.message);
      }
    },
    [verifyPayment]
  );

  // Polling automatique toutes les 5 secondes tant que la transaction Live est en attente
  useEffect(() => {
    if (!sheet || !pendingTx || txOutcome !== 'pending') return;
    const timer = window.setInterval(() => {
      void handleVerifyStatus(pendingTx.txRef, true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [sheet, pendingTx, txOutcome, handleVerifyStatus]);

  const lastSheetRef = useRef<ContributionSheet | null>(null);
  if (sheet) {
    lastSheetRef.current = sheet;
  }
  const activeSheet = sheet ?? lastSheetRef.current;

  if (!activeSheet) {
    return (
      <BottomSheetModal open={false} onClose={onClose} title="Contribuer">
        <div />
      </BottomSheetModal>
    );
  }

  const detectedFromPhone = detectOperator(phone);
  const effectiveOperator = detectedFromPhone ?? selectedOp;
  const effectiveOperatorMeta = getOperatorMeta(effectiveOperator);

  const operatorOptions: DropdownOption<MobileOperator>[] = OPERATORS.map(
    (op) => {
      const meta = getOperatorMeta(op);
      return {
        value: op,
        label: meta.label,
        description: meta.prefixes,
        prefix: (
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${meta.accentBg} ${meta.accentText}`}
          >
            {meta.shortLabel.slice(0, 1)}
          </span>
        ),
      };
    }
  );

  const isFixedAmount =
    activeSheet.visibility === 'private' &&
    activeSheet.amountType === 'fixed' &&
    Boolean(activeSheet.fixedAmount);

  const numericAmount =
    isFixedAmount && activeSheet.fixedAmount
      ? activeSheet.fixedAmount
      : Number(amountStr.replace(',', '.'));
  const validAmount =
    Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0;

  const feePercent =
    paymentMethod === 'card'
      ? gatewayConfig.cardFeePercent
      : gatewayConfig.mobileFeePercent;
  const feePreview = computeFee(validAmount, activeSheet.currency, feePercent);
  // Les frais passerelle & plateforme sont ajoutés en sus à la charge du payeur :
  // 100 % du montant saisi / demandé crédite la cagnotte, et totalCharged est débité via MaishaPay.
  const totalCharged =
    activeSheet.currency === 'USD'
      ? Math.round((validAmount + feePreview) * 100) / 100
      : Math.round(validAmount + feePreview);

  const presets =
    activeSheet.currency === 'USD'
      ? [10, 25, 50, 100]
      : [25000, 50000, 100000, 250000];

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    const detected = detectOperator(val);
    if (detected) setSelectedOp(detected);
  };

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (paymentMethod === 'card') {
      if (!gatewayConfig.cardEnabled) {
        setError(
          'Le paiement par carte bancaire (Diaspora) est préparé et sera activé en Phase 2.'
        );
        return;
      }
      if (!cardFirstname.trim() || !cardLastname.trim() || !cardEmail.trim()) {
        setError('Veuillez renseigner votre prénom, nom et e-mail pour 3D Secure.');
        return;
      }
      setSubmitting(true);
      const res = await initiateCardPayment({
        sheetId: activeSheet.id,
        amount: numericAmount,
        cardBrand,
        customerFirstname: cardFirstname,
        customerLastname: cardLastname,
        customerEmail: cardEmail,
        customerPhone: phone,
        customerCity: cardCity,
        isAnonymous,
      });
      setSubmitting(false);

      if (!res.ok || !res.data) {
        setError(
          res.error ?? 'Impossible d’initier la session carte MaishaPay.'
        );
        return;
      }

      setPendingTx(res.data.contribution);
      setCheckoutUrl(res.data.checkoutUrl ?? null);
      setTxOutcome(res.data.contribution.paymentStatus);
      setStatusMessage(
        res.data.message ??
          'Session 3D Secure créée. Poursuivez le paiement sur la page sécurisée MaishaPay.'
      );
      return;
    }

    setSubmitting(true);
    const res = await initiatePayment({
      sheetId: activeSheet.id,
      amount: numericAmount,
      phone,
      operatorOverride: effectiveOperator,
      contributorName,
      customerEmail: currentUser?.email,
      isAnonymous,
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? 'Impossible d’initier le paiement MaishaPay.');
      return;
    }

    setPendingTx(res.data.contribution);
    setTxOutcome(res.data.gatewayStatus);
    setStatusMessage(
      res.data.message ??
        `Prompt USSD envoyé sur ${phone.trim()} (${getOperatorMeta(res.data.contribution.operator).label}). Validez avec votre code PIN.`
    );
  };

  return (
    <BottomSheetModal
      open={Boolean(sheet)}
      onClose={onClose}
      onBack={
        pendingTx && txOutcome === 'pending'
          ? () => {
              setPendingTx(null);
              setCheckoutUrl(null);
            }
          : onClose
      }
      title={
        pendingTx
          ? paymentMethod === 'card'
            ? 'Paiement Carte 3D Secure'
            : 'Validation Mobile Money'
          : 'Contribuer'
      }
    >
      <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3.5 mb-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60">
            {activeSheet.visibility === 'public'
              ? 'Cagnotte publique'
              : 'Cotisation de groupe'}{' '}
            · {activeSheet.currency}
          </p>
          <StatusBadge
            label={
              gatewayConfig.gatewayMode === 'live'
                ? 'MaishaPay Live'
                : 'MaishaPay Sandbox'
            }
            tone={gatewayConfig.configured ? 'lime' : 'warning'}
            size="sm"
          />
        </div>
        <p className="text-[15px] font-bold text-[#202020] dark:text-[#f5f5f7] mt-1 leading-snug">
          {activeSheet.title}
        </p>
      </div>

      {!gatewayConfig.configured && !pendingTx && (
        <div className="mb-4 rounded-[16px] bg-[#fffbeb] dark:bg-amber-500/15 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#92400e] dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            Les clés API MaishaPay serveur (<code>MAISHAPAY_PUBLIC_KEY</code>,{' '}
            <code>MAISHAPAY_SECRET_KEY</code>) ne sont pas encore enregistrées
            dans Zenbase. Ajoutez-les dans les variables d’environnement Zenbase
            pour activer l’encaissement Live.
          </p>
        </div>
      )}

      {!pendingTx ? (
        <form onSubmit={(e) => void handleInitiate(e)} className="space-y-4">
          {/* Sélecteur de canal : Mobile Money (Actif) & Carte bancaire Diaspora (Phase 2) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod('mobile_money');
                setError(null);
              }}
              className={`rounded-[16px] p-3 text-left transition-all border ${
                paymentMethod === 'mobile_money'
                  ? 'bg-[#202020] text-white border-[#202020] dark:bg-[#c9f158] dark:text-[#141416] dark:border-[#c9f158]'
                  : 'bg-[#f2f3f5] text-[#202020] border-transparent hover:bg-[#e8eaee] dark:bg-[#252529] dark:text-[#f5f5f7]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                  Actif
                </span>
              </div>
              <p className="text-xs font-bold mt-1.5">Mobile Money</p>
              <p className="text-[10px] opacity-70 truncate">
                M-Pesa · Airtel · Orange
              </p>
            </button>

            <button
              type="button"
              disabled={!gatewayConfig.cardEnabled}
              onClick={() => {
                if (!gatewayConfig.cardEnabled) return;
                setPaymentMethod('card');
                setError(null);
              }}
              title={
                gatewayConfig.cardEnabled
                  ? 'Payer par carte Visa / Mastercard (3D Secure)'
                  : 'Phase 2 Diaspora · Bientôt disponible (Visa / Mastercard)'
              }
              className={`rounded-[16px] p-3 text-left transition-all border ${
                !gatewayConfig.cardEnabled
                  ? 'bg-[#f2f3f5]/70 dark:bg-[#252529]/55 text-[#202020]/45 dark:text-[#f5f5f7]/40 border-dashed border-[#202020]/15 dark:border-white/10 cursor-not-allowed'
                  : paymentMethod === 'card'
                    ? 'bg-[#202020] text-white border-[#202020] dark:bg-[#c9f158] dark:text-[#141416] dark:border-[#c9f158]'
                    : 'bg-[#f2f3f5] text-[#202020] border-transparent hover:bg-[#e8eaee] dark:bg-[#252529] dark:text-[#f5f5f7]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <CreditCard className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wide inline-flex items-center gap-0.5">
                  <Globe className="w-2.5 h-2.5" />
                  {gatewayConfig.cardEnabled ? 'Diaspora' : 'Phase 2'}
                </span>
              </div>
              <p className="text-xs font-bold mt-1.5">Carte bancaire</p>
              <p className="text-[10px] opacity-75 truncate">
                {gatewayConfig.cardEnabled
                  ? 'Visa · Mastercard 3DS'
                  : 'Bientôt · Diaspora (Visa/MC)'}
              </p>
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] mb-1.5">
              {isFixedAmount
                ? 'Montant fixe requis'
                : 'Montant libre de votre contribution'}
            </label>

            <div className="rounded-[20px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3 flex items-center justify-between gap-3">
              <input
                type="number"
                step={activeSheet.currency === 'USD' ? '0.01' : '500'}
                min="1"
                readOnly={isFixedAmount}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-full bg-transparent text-2xl font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
                placeholder="0"
              />
              <span className="text-sm font-bold text-[#202020]/60 dark:text-[#f5f5f7]/65 shrink-0">
                {activeSheet.currency}
              </span>
            </div>

            {!isFixedAmount && (
              <div className="grid grid-cols-4 gap-2 mt-2">
                {presets.map((val) => {
                  const active = Number(amountStr) === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmountStr(String(val))}
                      className={`h-9 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                          : 'bg-[#f2f3f5] text-[#202020] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:text-[#f5f5f7] dark:hover:bg-[#313137]'
                      }`}
                    >
                      {activeSheet.currency === 'USD'
                        ? `${val} $`
                        : `${val / 1000}k`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {paymentMethod === 'mobile_money' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
                  Numéro Mobile Money
                </label>
                {detectedFromPhone && (
                  <StatusBadge
                    label={`${getOperatorMeta(detectedFromPhone).shortLabel} détecté`}
                    tone="lime"
                    size="sm"
                  />
                )}
              </div>
              <PhoneInput
                value={phone}
                onChange={handlePhoneChange}
                placeholder="81 452 1908"
                required
              />

              <div className="mt-2.5">
                <Dropdown<MobileOperator>
                  fullWidth
                  ariaLabel="Réseau Mobile Money"
                  value={effectiveOperator}
                  options={operatorOptions}
                  disabled={Boolean(detectedFromPhone)}
                  onChange={(op) => {
                    if (!detectedFromPhone) {
                      setSelectedOp(op);
                    }
                  }}
                  trailingIcon={
                    detectedFromPhone ? (
                      <Check className="w-4 h-4 text-[#c9f158] shrink-0" />
                    ) : undefined
                  }
                  triggerClassName={
                    detectedFromPhone
                      ? '!opacity-100 !cursor-default bg-[#202020] text-white hover:bg-[#202020] dark:bg-[#2c2c32] dark:text-[#f5f5f7] dark:hover:bg-[#2c2c32] dark:ring-1 dark:ring-[#c9f158]/50 py-2.5'
                      : 'py-2.5'
                  }
                  renderValue={(selected) => (
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          detectedFromPhone
                            ? 'bg-[#c9f158] text-[#202020]'
                            : `${effectiveOperatorMeta.accentBg} ${effectiveOperatorMeta.accentText}`
                        }`}
                      >
                        {effectiveOperatorMeta.shortLabel.slice(0, 1)}
                      </span>
                      <span className="min-w-0 text-left">
                        <span className="block text-sm font-semibold leading-tight truncate">
                          {selected?.label ?? effectiveOperatorMeta.label}
                        </span>
                        <span
                          className={`block text-[11px] font-normal tabular-nums truncate ${
                            detectedFromPhone
                              ? 'text-white/60 dark:text-[#f5f5f7]/60'
                              : 'text-[#202020]/50 dark:text-[#f5f5f7]/50'
                          }`}
                        >
                          {detectedFromPhone
                            ? `${effectiveOperatorMeta.prefixes} · Détecté automatiquement`
                            : `${effectiveOperatorMeta.prefixes} · Sélection manuelle`}
                        </span>
                      </span>
                    </span>
                  )}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {CARD_BRANDS.map((brand) => {
                  const meta = getOperatorMeta(brand);
                  const active = cardBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => setCardBrand(brand)}
                      className={`px-3.5 py-2.5 rounded-[14px] text-xs font-bold flex items-center justify-between transition-colors ${
                        active
                          ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                          : 'bg-[#f2f3f5] text-[#202020] dark:bg-[#252529] dark:text-[#f5f5f7]'
                      }`}
                    >
                      <span>{meta.shortLabel}</span>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[16px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5">
                  <label className="block text-[11px] font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-0.5">
                    Prénom
                  </label>
                  <input
                    type="text"
                    required
                    value={cardFirstname}
                    onChange={(e) => setCardFirstname(e.target.value)}
                    placeholder="Jean"
                    className="w-full bg-transparent text-sm font-medium text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                  />
                </div>
                <div className="rounded-[16px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5">
                  <label className="block text-[11px] font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-0.5">
                    Nom
                  </label>
                  <input
                    type="text"
                    required
                    value={cardLastname}
                    onChange={(e) => setCardLastname(e.target.value)}
                    placeholder="Kabila"
                    className="w-full bg-transparent text-sm font-medium text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-[16px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5">
                <label className="block text-[11px] font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-0.5">
                  E-mail (requis pour reçu 3D Secure)
                </label>
                <input
                  type="email"
                  required
                  value={cardEmail}
                  onChange={(e) => setCardEmail(e.target.value)}
                  placeholder="nom@exemple.com"
                  className="w-full bg-transparent text-sm font-medium text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                />
              </div>

              <div className="rounded-[16px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5">
                <label className="block text-[11px] font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-0.5">
                  Ville / Pays (facultatif)
                </label>
                <input
                  type="text"
                  value={cardCity}
                  onChange={(e) => setCardCity(e.target.value)}
                  placeholder="Paris, Bruxelles, Montréal..."
                  className="w-full bg-transparent text-sm font-medium text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeSheet.visibility === 'public' && (
            <div className="space-y-2.5">
              <ToggleSwitch
                contained
                checked={isAnonymous}
                onChange={setIsAnonymous}
                label="Publier en mode anonyme"
                description="Votre identité et numéro restent masqués partout (public et suivi responsable)"
              />

              {paymentMethod === 'mobile_money' && !isAnonymous && !currentUser && (
                <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5">
                  <label className="block text-[11px] font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60 mb-0.5">
                    Votre nom (facultatif)
                  </label>
                  <input
                    type="text"
                    value={contributorName}
                    onChange={(e) => setContributorName(e.target.value)}
                    placeholder="Ex. Olivier Nzuzi"
                    className="w-full bg-transparent text-sm font-medium text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-3 text-xs space-y-1.5">
            <div className="flex justify-between text-[#202020]/70 dark:text-[#f5f5f7]/70">
              <span>Montant versé à la cagnotte (100 %)</span>
              <span className="tabular-nums font-semibold text-[#202020] dark:text-[#f5f5f7]">
                {formatMoney(validAmount, activeSheet.currency)}
              </span>
            </div>
            <div className="flex justify-between text-[#202020]/65 dark:text-[#f5f5f7]/65">
              <span>
                Frais passerelle & plateforme ({feePercent.toString().replace('.', ',')} % en sus)
              </span>
              <span className="tabular-nums font-medium">
                + {formatMoney(feePreview, activeSheet.currency)}
              </span>
            </div>
            <div className="pt-1.5 border-t border-[#202020]/10 dark:border-white/10 flex justify-between font-bold text-[#202020] dark:text-[#f5f5f7]">
              <span>
                Total débité ({paymentMethod === 'card' ? 'Carte 3DS' : 'Push USSD'})
              </span>
              <span className="tabular-nums">
                {formatMoney(totalCharged, activeSheet.currency)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-2xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <ActionButton
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
          >
            {paymentMethod === 'card'
              ? `Payer par carte · ${formatMoney(totalCharged, activeSheet.currency)}`
              : `Payer ${formatMoney(totalCharged, activeSheet.currency)}`}
          </ActionButton>
        </form>
      ) : (
        <div className="space-y-5">
          <div
            className={`rounded-[24px] p-5 text-center ${
              txOutcome === 'completed'
                ? 'bg-[#c9f158] text-[#202020]'
                : txOutcome === 'failed'
                  ? 'bg-[#fef2f2] text-[#991b1b] dark:bg-red-500/15 dark:text-red-300'
                  : 'bg-[#f2f3f5] text-[#202020] dark:bg-[#252529] dark:text-[#f5f5f7]'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center mb-3 ${
                txOutcome === 'completed'
                  ? 'bg-white'
                  : 'bg-white dark:bg-[#1c1c1f]'
              }`}
            >
              {txOutcome === 'completed' ? (
                <Check className="w-6 h-6 text-[#202020]" />
              ) : txOutcome === 'failed' ? (
                <X className="w-6 h-6 text-[#dc2626] dark:text-red-400" />
              ) : (
                <Loader2 className="w-5 h-5 animate-spin text-[#202020] dark:text-[#c9f158]" />
              )}
            </div>
            <p className="text-2xl font-bold tabular-nums">
              {formatMoney(
                pendingTx.currency === 'USD'
                  ? Math.round((pendingTx.amount + pendingTx.feeAmount) * 100) /
                      100
                  : Math.round(pendingTx.amount + pendingTx.feeAmount),
                pendingTx.currency
              )}
            </p>
            <p className="text-[11px] opacity-75 mt-1 tabular-nums">
              Cotisation {formatMoney(pendingTx.amount, pendingTx.currency)} +
              frais {formatMoney(pendingTx.feeAmount, pendingTx.currency)}
            </p>
            <p className="text-xs font-semibold mt-1 opacity-75">
              Référence : {pendingTx.txRef}
            </p>
            {pendingTx.operatorRef && (
              <p className="text-[11px] opacity-65 mt-0.5">
                Réf. opérateur : {pendingTx.operatorRef}
              </p>
            )}
            {statusMessage && (
              <p className="text-xs mt-3 leading-relaxed">{statusMessage}</p>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-2xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          {txOutcome === 'pending' && (
            <div className="space-y-2.5">
              {checkoutUrl && (
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-12 rounded-full bg-[#202020] dark:bg-[#c9f158] text-white dark:text-[#141416] text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Ouvrir la page sécurisée 3D Secure</span>
                </a>
              )}

              <ActionButton
                variant={checkoutUrl ? 'secondary' : 'primary'}
                size="lg"
                fullWidth
                loading={verifying}
                onClick={() => void handleVerifyStatus(pendingTx.txRef)}
              >
                <ShieldCheck className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
                <span>Vérifier mon paiement maintenant</span>
              </ActionButton>

              <p className="text-[11px] text-center text-[#202020]/50 dark:text-[#f5f5f7]/50">
                Vérification automatique en cours toutes les 5 secondes auprès de
                MaishaPay…
              </p>
            </div>
          )}

          {txOutcome === 'completed' && (
            <div className="space-y-2.5">
              <ActionButton
                variant="primary"
                size="lg"
                fullWidth
                onClick={onClose}
              >
                Terminer
              </ActionButton>
              <ActionButton
                variant="secondary"
                size="md"
                fullWidth
                loading={verifying}
                onClick={() => void handleVerifyStatus(pendingTx.txRef)}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-vérifier le reçu (idempotence)</span>
              </ActionButton>
            </div>
          )}

          {txOutcome === 'failed' && (
            <ActionButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                setPendingTx(null);
                setCheckoutUrl(null);
                setError(null);
              }}
            >
              Réessayer
            </ActionButton>
          )}
        </div>
      )}
    </BottomSheetModal>
  );
};
