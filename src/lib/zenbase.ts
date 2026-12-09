import { Zenbase } from '@hacp0012/zenbase-sdk';
import type {
  GroupRole,
  NotificationType,
  UserRole,
  UserStatus,
  WithdrawalStatus,
} from '../types/round';

const ZENBASE_ENDPOINT =
  import.meta.env.VITE_ZENBASE_ENDPOINT || 'https://zenbase.me';
const ZENBASE_PUBLIC_KEY =
  import.meta.env.VITE_ZENBASE_PUBLIC_KEY || '';

export const isZenbaseConfigured = Boolean(
  ZENBASE_ENDPOINT && ZENBASE_PUBLIC_KEY
);

/**
 * Client Zenbase navigateur (utilise exclusivement la clé publique zb_pub_...).
 * Toutes les opérations privilégiées (RBAC, gouvernance, MaishaPay) passent par
 * des Zenbase Web Functions côté serveur.
 */
export const zb = new Zenbase({
  endpoint: ZENBASE_ENDPOINT,
  apiKey: ZENBASE_PUBLIC_KEY,
  timeoutMs: 12000,
});

export interface ZenbaseProfileDocument {
  user_id: string;
  auth_email: string;
  name: string;
  email: string;
  phone: string;
  phone_normalized: string;
  address?: string;
  avatar_url?: string;
  avatar_file_id?: string;
  notif_invites?: boolean;
  hide_amounts?: boolean;
  role: UserRole;
  status: UserStatus;
}

export interface ResolveIdentifierResponse {
  found: boolean;
  auth_email?: string;
  status?: UserStatus;
  masked_target?: string;
  message?: string;
}

export interface CheckAvailabilityResponse {
  email_taken: boolean;
  phone_taken: boolean;
}

export interface AdminManageUserProfilePayload {
  record_id: string;
  user_id: string;
  auth_email: string;
  name: string;
  email: string;
  phone: string;
  phone_normalized: string;
  address?: string;
  avatar_url?: string;
  avatar_file_id?: string;
  notif_invites?: boolean;
  hide_amounts?: boolean;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

export interface AdminManageUserResponse {
  profile?: AdminManageUserProfilePayload;
  users?: AdminManageUserProfilePayload[];
  message?: string;
}

export interface ZenbaseGroupDocument {
  owner_id: string;
  created_by?: string;
  name: string;
  description?: string;
  theme: 'lime' | 'dark';
  logo_url?: string;
  logo_file_id?: string;
  invite_code?: string;
  deleted_at?: string;
}

export interface ZenbaseGroupMemberDocument {
  group_id: string;
  user_id: string;
  role: GroupRole;
  status: 'invited' | 'active' | 'declined' | 'left';
  invited_by: string;
  invited_at: string;
  responded_at?: string;
}

export interface ZenbaseContributionSheetDocument {
  creator_id: string;
  group_id: string;
  group_name?: string;
  title: string;
  description: string;
  visibility: 'private' | 'public';
  status:
    | 'draft'
    | 'pending_approval'
    | 'active'
    | 'rejected'
    | 'expired'
    | 'closed';
  rejection_reason?: string;
  approved_by?: string;
  approved_at?: string;
  currency: 'USD' | 'CDF';
  amount_type: 'fixed' | 'flexible';
  fixed_amount?: number;
  target_amount?: number;
  is_mandatory: boolean;
  expires_at?: string;
  image_url?: string;
  image_file_id?: string;
}

export interface ZenbaseWithdrawalRequestDocument {
  group_id: string;
  sheet_id?: string;
  requested_by: string;
  amount: number;
  currency: 'USD' | 'CDF';
  destination_phone: string;
  operator: 'mpesa' | 'airtel' | 'orange';
  status: WithdrawalStatus;
  processed_by?: string;
  processed_at?: string;
  completed_at?: string;
  cancelled_at?: string;
  rejection_reason?: string;
  payout_tx_ref?: string;
  provider_ref?: string;
  payout_error?: string;
}

export interface ZenbaseContributionDocument {
  tx_ref: string;
  sheet_id: string;
  group_id: string;
  sheet_visibility: 'public' | 'private';
  user_id?: string;
  contributor_name: string;
  is_anonymous: boolean;
  phone?: string;
  payment_method: 'mobile_money' | 'card';
  operator: 'mpesa' | 'airtel' | 'orange' | 'visa' | 'mastercard';
  currency: 'USD' | 'CDF';
  amount: number;
  fee_amount: number;
  net_amount: number;
  payment_status: 'pending' | 'completed' | 'failed';
  provider_ref?: string;
  operator_ref?: string;
  checkout_url?: string;
  failure_reason?: string;
  paid_at?: string;
}

export interface ZenbaseSheetWalletDocument {
  sheet_id: string;
  group_id: string;
  currency: 'USD' | 'CDF';
  gross_collected: number;
  fees_total: number;
  net_balance: number;
  total_withdrawn: number;
}

export interface ZenbaseLedgerEntryDocument {
  sheet_id: string;
  group_id?: string;
  currency: 'USD' | 'CDF';
  reference_type: 'contribution' | 'withdrawal' | 'refund';
  reference_id: string;
  direction: 'credit' | 'debit';
  gross_amount: number;
  fee_amount: number;
  net_amount: number;
  balance_after: number;
  note: string;
}

export interface ZenbaseNotificationDocument {
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  group_id?: string;
  invite_id?: string;
  sheet_id?: string;
  withdrawal_id?: string;
  read_at?: string;
}
