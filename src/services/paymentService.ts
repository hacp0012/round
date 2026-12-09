import { zb } from '../lib/zenbase';
import type {
  CardBrand,
  Contribution,
  GatewayConfig,
  LedgerEntry,
  MobileOperator,
  SheetWallet,
  WithdrawalRequest,
} from '../types/round';
import type { ServiceResult } from './userAuthService';

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function extractError(
  res: { data: { message?: string } | null; error: string | null },
  fallback: string
): string {
  if (res.data?.message) return res.data.message;
  if (res.error) return res.error;
  return fallback;
}

export const DEFAULT_GATEWAY_CONFIG: GatewayConfig = {
  configured: false,
  gatewayMode: 'live',
  mobileMoneyEnabled: true,
  mobileFeePercent: 2.5,
  cardEnabled: false,
  cardFeePercent: 3.5,
  b2cEnabled: true,
};

export async function fetchGatewayConfig(): Promise<
  ServiceResult<GatewayConfig>
> {
  if (isBrowserOffline()) {
    return { ok: false, error: 'Mode hors-ligne actif.' };
  }
  const res = await zb.functions.invoke<GatewayConfig>('maishapay-payments', {
    action: 'get_gateway_config',
  });
  if (res.error || !res.data) {
    return {
      ok: false,
      error: extractError(
        res as { data: { message?: string } | null; error: string | null },
        'Impossible de lire la configuration MaishaPay.'
      ),
    };
  }
  return { ok: true, data: res.data };
}

export interface InitPaymentResponse {
  contribution: Contribution;
  wallet?: SheetWallet | null;
  ledgerEntry?: LedgerEntry | null;
  checkoutUrl?: string | null;
  gatewayStatus: 'pending' | 'completed' | 'failed';
  message?: string;
}

export async function initiateMobileMoneyPaymentInZenbase(input: {
  sheetId: string;
  amount: number;
  phone: string;
  operator: MobileOperator;
  contributorName?: string;
  customerEmail?: string;
  isAnonymous?: boolean;
  callbackUrl?: string;
}): Promise<ServiceResult<InitPaymentResponse>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour initier un paiement Mobile Money.',
    };
  }

  const res = await zb.functions.invoke<InitPaymentResponse>(
    'maishapay-payments',
    {
      action: 'init_mobile_money',
      sheet_id: input.sheetId,
      amount: input.amount,
      phone: input.phone,
      operator: input.operator,
      contributor_name: input.contributorName ?? '',
      customer_email: input.customerEmail ?? '',
      is_anonymous: Boolean(input.isAnonymous),
      callback_url: input.callbackUrl ?? '',
    }
  );

  if (res.error || !res.data?.contribution) {
    return {
      ok: false,
      error: extractError(res, 'Impossible d’initier le paiement MaishaPay.'),
    };
  }
  return { ok: true, data: res.data };
}

export async function initiateCardPaymentInZenbase(input: {
  sheetId: string;
  amount: number;
  cardBrand: CardBrand;
  customerFirstname: string;
  customerLastname: string;
  customerEmail: string;
  customerPhone?: string;
  customerAddress?: string;
  customerCity?: string;
  isAnonymous?: boolean;
  callbackUrl?: string;
}): Promise<ServiceResult<InitPaymentResponse>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour initier un paiement par carte.',
    };
  }

  const res = await zb.functions.invoke<InitPaymentResponse>(
    'maishapay-payments',
    {
      action: 'init_card_payment',
      sheet_id: input.sheetId,
      amount: input.amount,
      card_brand: input.cardBrand,
      contributor_name: `${input.customerFirstname} ${input.customerLastname}`.trim(),
      customer_firstname: input.customerFirstname,
      customer_lastname: input.customerLastname,
      customer_email: input.customerEmail,
      phone: input.customerPhone ?? '',
      customer_address: input.customerAddress ?? '',
      customer_city: input.customerCity ?? '',
      is_anonymous: Boolean(input.isAnonymous),
      callback_url: input.callbackUrl ?? '',
    }
  );

  if (res.error || !res.data?.contribution) {
    return {
      ok: false,
      error: extractError(
        res,
        'Impossible d’initier le paiement par carte bancaire.'
      ),
    };
  }
  return { ok: true, data: res.data };
}

export interface VerifyPaymentResponse {
  alreadyProcessed: boolean;
  outcome: 'pending' | 'completed' | 'failed';
  contribution: Contribution;
  wallet?: SheetWallet | null;
  ledgerEntry?: LedgerEntry | null;
  message?: string;
}

export async function verifyPaymentInZenbase(
  txRef: string
): Promise<ServiceResult<VerifyPaymentResponse>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour vérifier le statut du paiement.',
    };
  }
  const res = await zb.functions.invoke<VerifyPaymentResponse>(
    'maishapay-payments',
    {
      action: 'verify_payment',
      tx_ref: txRef,
    }
  );
  if (res.error || !res.data) {
    return {
      ok: false,
      error: extractError(res, 'Impossible de vérifier ce paiement.'),
    };
  }
  return { ok: true, data: res.data };
}

export async function forwardPaymentCallbackInZenbase(params: {
  transactionRefId: string;
  status?: string;
  operatorRefId?: string;
  description?: string;
}): Promise<ServiceResult<VerifyPaymentResponse>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour finaliser le retour de paiement.',
    };
  }
  const res = await zb.functions.invoke<VerifyPaymentResponse>(
    'maishapay-payments',
    {
      action: 'webhook_callback',
      transactionRefId: params.transactionRefId,
      status: params.status ?? '',
      operatorRefId: params.operatorRefId ?? '',
      description: params.description ?? '',
    }
  );
  if (res.error || !res.data) {
    return {
      ok: false,
      error: extractError(res, 'Impossible de traiter le retour MaishaPay.'),
    };
  }
  return { ok: true, data: res.data };
}

export interface ExecuteB2CPayoutResponse {
  alreadyProcessed: boolean;
  withdrawal: WithdrawalRequest;
  wallet?: SheetWallet | null;
  ledgerEntry?: LedgerEntry | null;
  message?: string;
}

export async function executeB2CPayoutInZenbase(
  withdrawalId: string
): Promise<ServiceResult<ExecuteB2CPayoutResponse>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour exécuter le transfert B2C.',
    };
  }
  if (!zb.auth.isAuthenticated()) {
    return { ok: false, error: 'Authentification Super Admin requise.' };
  }
  const res = await zb.functions.invoke<ExecuteB2CPayoutResponse>(
    'maishapay-payments',
    {
      action: 'execute_b2c_payout',
      withdrawal_id: withdrawalId,
    }
  );
  if (res.error || !res.data?.withdrawal) {
    return {
      ok: false,
      error: extractError(
        res,
        'Impossible d’exécuter le transfert B2C MaishaPay.'
      ),
    };
  }
  return { ok: true, data: res.data };
}
