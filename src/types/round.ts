export type UserRole = 'super_admin' | 'member';
export type GroupRole = 'group_admin' | 'member';
export type UserStatus = 'active' | 'suspended';
export type Currency = 'USD' | 'CDF';

export type GroupMemberStatus = 'invited' | 'active' | 'declined' | 'left';
export type SheetVisibility = 'public' | 'private';
export type SheetStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'rejected'
  | 'expired'
  | 'closed';
export type AmountType = 'fixed' | 'flexible';

export type MobileOperator = 'mpesa' | 'airtel' | 'orange';
export type CardBrand = 'visa' | 'mastercard';
export type PaymentMethod = 'mobile_money' | 'card';
export type PaymentOperator = MobileOperator | CardBrand;
export type PaymentStatus = 'pending' | 'completed' | 'failed';
export type LedgerReferenceType = 'contribution' | 'withdrawal' | 'refund';
export type LedgerDirection = 'credit' | 'debit';
export type WithdrawalStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export type NotificationType =
  | 'group_invite'
  | 'group_admin_assigned'
  | 'sheet_approved'
  | 'sheet_rejected'
  | 'withdrawal_update';

export type AppSpace = 'public' | 'member' | 'group-admin' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password?: string;
  address?: string;
  avatarUrl?: string;
  avatarFileId?: string;
  notifInvites?: boolean;
  hideAmounts?: boolean;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdBy?: string;
  theme: 'lime' | 'dark';
  logoUrl?: string;
  logoFileId?: string;
  inviteCode?: string;
  createdAt: string;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  status: GroupMemberStatus;
  invitedBy: string;
  invitedAt: string;
  respondedAt: string | null;
}

export interface ContributionSheet {
  id: string;
  creatorId: string;
  groupId: string;
  groupName?: string;
  title: string;
  description: string;
  visibility: SheetVisibility;
  status: SheetStatus;
  rejectionReason: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  currency: Currency;
  amountType: AmountType;
  fixedAmount: number | null;
  targetAmount: number | null;
  isMandatory: boolean;
  expiresAt: string | null;
  imageUrl?: string;
  imageFileId?: string;
  createdAt: string;
}

export interface Contribution {
  id: string;
  txRef: string;
  sheetId: string;
  groupId?: string;
  userId: string | null;
  contributorName: string;
  isAnonymous: boolean;
  phone: string;
  paymentMethod?: PaymentMethod;
  operator: PaymentOperator;
  currency: Currency;
  amount: number;
  feeAmount: number;
  paymentStatus: PaymentStatus;
  providerRef?: string;
  operatorRef?: string;
  checkoutUrl?: string;
  failureReason?: string;
  paidAt: string;
}

export interface GatewayConfig {
  configured: boolean;
  gatewayMode: 'live' | 'sandbox';
  mobileMoneyEnabled: boolean;
  mobileFeePercent: number;
  cardEnabled: boolean;
  cardFeePercent: number;
  b2cEnabled: boolean;
}

export interface SheetWallet {
  sheetId: string;
  currency: Currency;
  grossCollected: number;
  feesTotal: number;
  netBalance: number;
  totalWithdrawn: number;
}

export interface LedgerEntry {
  id: string;
  sheetId: string;
  currency: Currency;
  referenceType: LedgerReferenceType;
  referenceId: string;
  direction: LedgerDirection;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  balanceAfter: number;
  note: string;
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  groupId: string;
  sheetId: string | null;
  requestedBy: string;
  currency: Currency;
  amount: number;
  destinationPhone: string;
  operator: MobileOperator;
  status: WithdrawalStatus;
  processedBy: string | null;
  processedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  rejectionReason: string | null;
  payoutTxRef?: string;
  providerRef?: string;
  payoutError?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  groupId?: string;
  inviteId?: string;
  sheetId?: string;
  withdrawalId?: string;
  readAt: string | null;
  createdAt: string;
}

export interface ContactSettings {
  headline: string;
  intro: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  hours: string;
  responseTime: string;
}

export interface AboutValueItem {
  id: string;
  title: string;
  description: string;
}

export interface AboutStatItem {
  id: string;
  value: string;
  label: string;
}

export interface AboutSettings {
  headline: string;
  subtitle: string;
  mission: string;
  values: AboutValueItem[];
  stats: AboutStatItem[];
}

export interface SiteSettings {
  contact: ContactSettings;
  about: AboutSettings;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface RoundState {
  currentUserId: string | null;
  users: User[];
  groups: Group[];
  groupMembers: GroupMember[];
  sheets: ContributionSheet[];
  contributions: Contribution[];
  wallets: Record<string, SheetWallet>;
  ledger: LedgerEntry[];
  withdrawals: WithdrawalRequest[];
  notifications: AppNotification[];
  siteSettings: SiteSettings;
  contactMessages: ContactMessage[];
}
