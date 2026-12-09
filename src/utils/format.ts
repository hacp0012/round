import { Currency, MobileOperator, PaymentOperator } from '../types/round';

export const FEE_RATE = 0.025; // 2.5% frais agrégateur + plateforme

export function formatMoney(amount: number, currency: Currency): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'USD') {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe) + ' $';
  }
  return (
    new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.round(safe)) + ' FC'
  );
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDayHeader(iso: string): string {
  const d = new Date(iso);
  const str = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  }).format(d);
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function isExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() <= Date.now();
}

export function isExpiringSoon(expiresAt: string | null, daysThreshold = 7): boolean {
  if (!expiresAt) return false;
  const diff = new Date(expiresAt).getTime() - Date.now();
  return diff > 0 && diff <= daysThreshold * 24 * 60 * 60 * 1000;
}

export function daysRemaining(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

export function detectOperator(phone: string): MobileOperator | null {
  const digits = phone.replace(/\D/g, '');
  let local = digits;
  if (local.startsWith('243')) {
    local = local.slice(3);
  } else if (local.startsWith('0')) {
    local = local.slice(1);
  }
  const prefix = local.slice(0, 2);
  if (['81', '82', '83'].includes(prefix)) return 'mpesa';
  if (['97', '98', '99'].includes(prefix)) return 'airtel';
  if (['84', '85', '89', '80'].includes(prefix)) return 'orange';
  return null;
}

export function getOperatorMeta(operator: PaymentOperator): {
  label: string;
  shortLabel: string;
  prefixes: string;
  accentBg: string;
  accentText: string;
} {
  switch (operator) {
    case 'mpesa':
      return {
        label: 'M-Pesa Vodacom',
        shortLabel: 'M-Pesa',
        prefixes: '+243 81 / 82 / 83',
        accentBg: 'bg-[#e9f7ef]',
        accentText: 'text-[#15803d]',
      };
    case 'airtel':
      return {
        label: 'Airtel Money',
        shortLabel: 'Airtel',
        prefixes: '+243 97 / 99',
        accentBg: 'bg-[#fef2f2]',
        accentText: 'text-[#dc2626]',
      };
    case 'orange':
      return {
        label: 'Orange Money',
        shortLabel: 'Orange',
        prefixes: '+243 84 / 85 / 89',
        accentBg: 'bg-[#fff7ed]',
        accentText: 'text-[#ea580c]',
      };
    case 'visa':
      return {
        label: 'Carte Visa (3D Secure)',
        shortLabel: 'Visa',
        prefixes: 'Paiement international · Diaspora',
        accentBg: 'bg-[#eff6ff]',
        accentText: 'text-[#1d4ed8]',
      };
    case 'mastercard':
      return {
        label: 'Mastercard (3D Secure)',
        shortLabel: 'Mastercard',
        prefixes: 'Paiement international · Diaspora',
        accentBg: 'bg-[#fef3c7]',
        accentText: 'text-[#b45309]',
      };
  }
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function computeFee(
  amount: number,
  currency: Currency,
  feePercent = FEE_RATE * 100
): number {
  const raw = amount * (feePercent / 100);
  return currency === 'USD' ? Math.round(raw * 100) / 100 : Math.round(raw);
}
