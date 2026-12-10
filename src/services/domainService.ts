import type { ZenbaseDocument } from '@hacp0012/zenbase-sdk';
import {
  zb,
  type ZenbaseContributionDocument,
  type ZenbaseContributionSheetDocument,
  type ZenbaseGroupDocument,
  type ZenbaseGroupMemberDocument,
  type ZenbaseLedgerEntryDocument,
  type ZenbaseNotificationDocument,
  type ZenbaseSheetWalletDocument,
  type ZenbaseWithdrawalRequestDocument,
} from '../lib/zenbase';
import type {
  AmountType,
  AppNotification,
  Contribution,
  ContributionSheet,
  Currency,
  Group,
  GroupMember,
  GroupMemberStatus,
  GroupRole,
  LedgerDirection,
  LedgerEntry,
  LedgerReferenceType,
  MobileOperator,
  NotificationType,
  PaymentOperator,
  PaymentStatus,
  SheetStatus,
  SheetVisibility,
  SheetWallet,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/round';
import type { ServiceResult } from './userAuthService';

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function mapGroupDoc(doc: ZenbaseDocument<ZenbaseGroupDocument>): Group {
  const raw = (doc.data ?? doc) as Partial<ZenbaseGroupDocument>;
  const logoFileId = raw.logo_file_id ? String(raw.logo_file_id) : undefined;
  const logoUrl = logoFileId
    ? zb.storage.getImageUrl(logoFileId, {
        width: 256,
        height: 256,
        fit: 'cover',
        quality: 82,
        format: 'auto',
      })
    : raw.logo_url
      ? String(raw.logo_url)
      : undefined;
  return {
    id: doc.id,
    ownerId: String(raw.owner_id ?? ''),
    createdBy: raw.created_by ? String(raw.created_by) : undefined,
    name: String(raw.name ?? ''),
    description: String(raw.description ?? ''),
    theme: raw.theme === 'dark' ? 'dark' : 'lime',
    logoUrl,
    logoFileId,
    inviteCode: raw.invite_code ? String(raw.invite_code) : undefined,
    createdAt: doc.created_at ?? new Date().toISOString(),
  };
}

function mapGroupMemberDoc(
  doc: ZenbaseDocument<ZenbaseGroupMemberDocument>
): GroupMember {
  const raw = (doc.data ?? doc) as Partial<ZenbaseGroupMemberDocument>;
  const validStatus: GroupMemberStatus =
    raw.status === 'active' ||
    raw.status === 'declined' ||
    raw.status === 'left'
      ? raw.status
      : 'invited';
  const validRole: GroupRole =
    raw.role === 'group_admin' ? 'group_admin' : 'member';
  return {
    id: doc.id,
    groupId: String(raw.group_id ?? ''),
    userId: String(raw.user_id ?? ''),
    role: validRole,
    status: validStatus,
    invitedBy: String(raw.invited_by ?? ''),
    invitedAt: String(
      raw.invited_at ?? doc.created_at ?? new Date().toISOString()
    ),
    respondedAt: raw.responded_at ? String(raw.responded_at) : null,
  };
}

function mapSheetDoc(
  doc: ZenbaseDocument<ZenbaseContributionSheetDocument>
): ContributionSheet {
  const raw = (doc.data ?? doc) as Partial<ZenbaseContributionSheetDocument>;
  const visibility: SheetVisibility =
    raw.visibility === 'public' ? 'public' : 'private';
  const status: SheetStatus =
    raw.status === 'pending_approval' ||
    raw.status === 'active' ||
    raw.status === 'rejected' ||
    raw.status === 'expired' ||
    raw.status === 'closed'
      ? raw.status
      : 'draft';
  const currency: Currency = raw.currency === 'CDF' ? 'CDF' : 'USD';
  const amountType: AmountType =
    visibility === 'public'
      ? 'flexible'
      : raw.amount_type === 'flexible'
        ? 'flexible'
        : 'fixed';
  const fixedAmt = Number(raw.fixed_amount ?? 0);
  const targetAmt = Number(raw.target_amount ?? 0);
  const imageFileId = raw.image_file_id ? String(raw.image_file_id) : undefined;
  const imageUrl = imageFileId
    ? zb.storage.getImageUrl(imageFileId, {
        width: 960,
        fit: 'inside',
        quality: 82,
        format: 'auto',
      })
    : raw.image_url
      ? String(raw.image_url)
      : undefined;

  return {
    id: doc.id,
    creatorId: String(raw.creator_id ?? ''),
    groupId: String(raw.group_id ?? ''),
    groupName: raw.group_name ? String(raw.group_name) : undefined,
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    visibility,
    status,
    rejectionReason: raw.rejection_reason ? String(raw.rejection_reason) : null,
    approvedBy: raw.approved_by ? String(raw.approved_by) : null,
    approvedAt: raw.approved_at ? String(raw.approved_at) : null,
    currency,
    amountType,
    fixedAmount: amountType === 'fixed' && fixedAmt > 0 ? fixedAmt : null,
    targetAmount: targetAmt > 0 ? targetAmt : null,
    isMandatory: Boolean(raw.is_mandatory),
    expiresAt: raw.expires_at ? String(raw.expires_at) : null,
    imageUrl,
    imageFileId,
    createdAt: doc.created_at ?? new Date().toISOString(),
  };
}

function mapWithdrawalDoc(
  doc: ZenbaseDocument<ZenbaseWithdrawalRequestDocument>
): WithdrawalRequest {
  const raw = (doc.data ?? doc) as Partial<ZenbaseWithdrawalRequestDocument>;
  const status: WithdrawalStatus =
    raw.status === 'processing' ||
    raw.status === 'completed' ||
    raw.status === 'cancelled' ||
    raw.status === 'rejected'
      ? raw.status
      : 'pending';
  const operator: MobileOperator =
    raw.operator === 'airtel' || raw.operator === 'orange'
      ? raw.operator
      : 'mpesa';
  return {
    id: doc.id,
    groupId: String(raw.group_id ?? ''),
    sheetId: raw.sheet_id ? String(raw.sheet_id) : null,
    requestedBy: String(raw.requested_by ?? ''),
    currency: raw.currency === 'CDF' ? 'CDF' : 'USD',
    amount: Number(raw.amount ?? 0),
    destinationPhone: String(raw.destination_phone ?? ''),
    operator,
    status,
    processedBy: raw.processed_by ? String(raw.processed_by) : null,
    processedAt: raw.processed_at ? String(raw.processed_at) : null,
    completedAt: raw.completed_at ? String(raw.completed_at) : null,
    cancelledAt: raw.cancelled_at ? String(raw.cancelled_at) : null,
    rejectionReason: raw.rejection_reason ? String(raw.rejection_reason) : null,
    payoutTxRef: raw.payout_tx_ref ? String(raw.payout_tx_ref) : undefined,
    providerRef: raw.provider_ref ? String(raw.provider_ref) : undefined,
    payoutError: raw.payout_error ? String(raw.payout_error) : undefined,
    createdAt: doc.created_at ?? new Date().toISOString(),
  };
}

function mapContributionDoc(
  doc: ZenbaseDocument<ZenbaseContributionDocument>
): Contribution {
  const raw = (doc.data ?? doc) as Partial<ZenbaseContributionDocument>;
  const opRaw = String(raw.operator ?? 'mpesa');
  const operator: PaymentOperator =
    opRaw === 'airtel' ||
    opRaw === 'orange' ||
    opRaw === 'visa' ||
    opRaw === 'mastercard'
      ? opRaw
      : 'mpesa';
  const paymentStatus: PaymentStatus =
    raw.payment_status === 'completed' || raw.payment_status === 'failed'
      ? raw.payment_status
      : 'pending';
  return {
    id: doc.id,
    txRef: String(raw.tx_ref ?? ''),
    sheetId: String(raw.sheet_id ?? ''),
    groupId: raw.group_id ? String(raw.group_id) : undefined,
    userId: raw.user_id ? String(raw.user_id) : null,
    contributorName: String(raw.contributor_name ?? 'Contributeur'),
    isAnonymous: Boolean(raw.is_anonymous),
    phone: String(raw.phone ?? ''),
    paymentMethod: raw.payment_method === 'card' ? 'card' : 'mobile_money',
    operator,
    currency: raw.currency === 'CDF' ? 'CDF' : 'USD',
    amount: Number(raw.amount ?? 0),
    feeAmount: Number(raw.fee_amount ?? 0),
    paymentStatus,
    providerRef: raw.provider_ref ? String(raw.provider_ref) : undefined,
    operatorRef: raw.operator_ref ? String(raw.operator_ref) : undefined,
    checkoutUrl: raw.checkout_url ? String(raw.checkout_url) : undefined,
    failureReason: raw.failure_reason ? String(raw.failure_reason) : undefined,
    paidAt: String(raw.paid_at || doc.created_at || new Date().toISOString()),
  };
}

function mapWalletDoc(
  doc: ZenbaseDocument<ZenbaseSheetWalletDocument>
): SheetWallet {
  const raw = (doc.data ?? doc) as Partial<ZenbaseSheetWalletDocument>;
  return {
    sheetId: String(raw.sheet_id ?? ''),
    currency: raw.currency === 'CDF' ? 'CDF' : 'USD',
    grossCollected: Number(raw.gross_collected ?? 0),
    feesTotal: Number(raw.fees_total ?? 0),
    netBalance: Number(raw.net_balance ?? 0),
    totalWithdrawn: Number(raw.total_withdrawn ?? 0),
  };
}

function mapLedgerDoc(
  doc: ZenbaseDocument<ZenbaseLedgerEntryDocument>
): LedgerEntry {
  const raw = (doc.data ?? doc) as Partial<ZenbaseLedgerEntryDocument>;
  const refType: LedgerReferenceType =
    raw.reference_type === 'withdrawal' || raw.reference_type === 'refund'
      ? raw.reference_type
      : 'contribution';
  const direction: LedgerDirection =
    raw.direction === 'debit' ? 'debit' : 'credit';
  return {
    id: doc.id,
    sheetId: String(raw.sheet_id ?? ''),
    currency: raw.currency === 'CDF' ? 'CDF' : 'USD',
    referenceType: refType,
    referenceId: String(raw.reference_id ?? ''),
    direction,
    grossAmount: Number(raw.gross_amount ?? 0),
    feeAmount: Number(raw.fee_amount ?? 0),
    netAmount: Number(raw.net_amount ?? 0),
    balanceAfter: Number(raw.balance_after ?? 0),
    note: String(raw.note ?? ''),
    createdAt: doc.created_at ?? new Date().toISOString(),
  };
}

function mapNotificationDoc(
  doc: ZenbaseDocument<ZenbaseNotificationDocument>
): AppNotification {
  const raw = (doc.data ?? doc) as Partial<ZenbaseNotificationDocument>;
  const type: NotificationType =
    raw.type === 'group_admin_assigned' ||
    raw.type === 'sheet_approved' ||
    raw.type === 'sheet_rejected' ||
    raw.type === 'withdrawal_update'
      ? raw.type
      : 'group_invite';
  return {
    id: doc.id,
    userId: String(raw.user_id ?? ''),
    type,
    title: String(raw.title ?? ''),
    message: String(raw.message ?? ''),
    groupId: raw.group_id ? String(raw.group_id) : undefined,
    inviteId: raw.invite_id ? String(raw.invite_id) : undefined,
    sheetId: raw.sheet_id ? String(raw.sheet_id) : undefined,
    withdrawalId: raw.withdrawal_id ? String(raw.withdrawal_id) : undefined,
    readAt: raw.read_at ? String(raw.read_at) : null,
    createdAt: doc.created_at ?? new Date().toISOString(),
  };
}

function extractFunctionError(
  res: { data: { message?: string } | null; error: string | null },
  fallback: string
): string {
  if (res.data?.message) return res.data.message;
  if (res.error) return res.error;
  return fallback;
}

export async function fetchDomainCollections(isAuthenticated: boolean): Promise<
  ServiceResult<{
    groups: Group[];
    groupMembers: GroupMember[];
    sheets: ContributionSheet[];
    contributions: Contribution[];
    wallets: Record<string, SheetWallet>;
    ledger: LedgerEntry[];
    withdrawals: WithdrawalRequest[];
    notifications: AppNotification[];
  }>
> {
  if (isBrowserOffline()) {
    return { ok: false, error: 'Mode hors-ligne actif.' };
  }

  const walletsToMap = (list: SheetWallet[]): Record<string, SheetWallet> => {
    const map: Record<string, SheetWallet> = {};
    for (const w of list) {
      if (w.sheetId) map[w.sheetId] = w;
    }
    return map;
  };

  if (!isAuthenticated) {
    const [sheetsRes, contribRes, walletsRes] = await Promise.all([
      zb
        .collection<ZenbaseContributionSheetDocument>('contribution_sheets')
        .orderBy('created_at', 'desc')
        .limit(500)
        .get(),
      zb
        .collection<ZenbaseContributionDocument>('contributions')
        .orderBy('created_at', 'desc')
        .limit(500)
        .get(),
      zb
        .collection<ZenbaseSheetWalletDocument>('sheet_wallets')
        .limit(500)
        .get(),
    ]);

    if (sheetsRes.error) {
      return { ok: false, error: sheetsRes.error };
    }

    return {
      ok: true,
      data: {
        groups: [],
        groupMembers: [],
        sheets: (sheetsRes.data ?? []).map(mapSheetDoc),
        contributions: (contribRes.data ?? []).map(mapContributionDoc),
        wallets: walletsToMap((walletsRes.data ?? []).map(mapWalletDoc)),
        ledger: [],
        withdrawals: [],
        notifications: [],
      },
    };
  }

  const [
    groupsRes,
    membersRes,
    sheetsRes,
    contribRes,
    walletsRes,
    ledgerRes,
    withdrawalsRes,
    notificationsRes,
  ] = await Promise.all([
    zb
      .collection<ZenbaseGroupDocument>('groups')
      .orderBy('created_at', 'desc')
      .limit(500)
      .get(),
    zb
      .collection<ZenbaseGroupMemberDocument>('group_members')
      .orderBy('created_at', 'desc')
      .limit(1000)
      .get(),
    zb
      .collection<ZenbaseContributionSheetDocument>('contribution_sheets')
      .orderBy('created_at', 'desc')
      .limit(500)
      .get(),
    zb
      .collection<ZenbaseContributionDocument>('contributions')
      .orderBy('created_at', 'desc')
      .limit(1000)
      .get(),
    zb
      .collection<ZenbaseSheetWalletDocument>('sheet_wallets')
      .limit(500)
      .get(),
    zb
      .collection<ZenbaseLedgerEntryDocument>('ledger_entries')
      .orderBy('created_at', 'desc')
      .limit(1000)
      .get(),
    zb
      .collection<ZenbaseWithdrawalRequestDocument>('withdrawal_requests')
      .orderBy('created_at', 'desc')
      .limit(500)
      .get(),
    zb
      .collection<ZenbaseNotificationDocument>('notifications')
      .orderBy('created_at', 'desc')
      .limit(200)
      .get(),
  ]);

  if (groupsRes.error || membersRes.error || sheetsRes.error) {
    return {
      ok: false,
      error:
        groupsRes.error ||
        membersRes.error ||
        sheetsRes.error ||
        'Erreur de synchronisation Zenbase.',
    };
  }

  return {
    ok: true,
    data: {
      groups: (groupsRes.data ?? []).map(mapGroupDoc),
      groupMembers: (membersRes.data ?? []).map(mapGroupMemberDoc),
      sheets: (sheetsRes.data ?? []).map(mapSheetDoc),
      contributions: (contribRes.data ?? []).map(mapContributionDoc),
      wallets: walletsToMap((walletsRes.data ?? []).map(mapWalletDoc)),
      ledger: (ledgerRes.data ?? []).map(mapLedgerDoc),
      withdrawals: (withdrawalsRes.data ?? []).map(mapWithdrawalDoc),
      notifications: (notificationsRes.data ?? []).map(mapNotificationDoc),
    },
  };
}

async function invokeDomainOp<T extends { message?: string }>(
  payload: Record<string, unknown>,
  fallbackError: string
): Promise<ServiceResult<T>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error:
        'Connexion Internet requise pour enregistrer cette action sur Zenbase.',
    };
  }
  if (!zb.auth.isAuthenticated()) {
    return { ok: false, error: 'Authentification requise.' };
  }
  const res = await zb.functions.invoke<T>('round-domain-ops', payload);
  if (res.error || !res.data) {
    return {
      ok: false,
      error: extractFunctionError(res, fallbackError),
    };
  }
  return { ok: true, data: res.data };
}

/* ==================== GROUPES ==================== */
export async function createGroupInZenbase(input: {
  name: string;
  ownerId: string;
}): Promise<ServiceResult<{ group: Group; membership: GroupMember }>> {
  return invokeDomainOp<{
    group: Group;
    membership: GroupMember;
    message?: string;
  }>(
    {
      action: 'create_group',
      name: input.name,
      owner_id: input.ownerId,
    },
    'Impossible de créer le groupe.'
  );
}

export async function assignGroupAdminInZenbase(
  groupId: string,
  ownerId: string
): Promise<ServiceResult<{ group: Group; memberships: GroupMember[] }>> {
  return invokeDomainOp<{
    group: Group;
    memberships: GroupMember[];
    message?: string;
  }>(
    {
      action: 'assign_group_admin',
      group_id: groupId,
      owner_id: ownerId,
    },
    'Impossible de réassigner l’administrateur du groupe.'
  );
}

export async function updateGroupInZenbase(
  groupId: string,
  patch: {
    name?: string;
    description?: string;
    theme?: 'lime' | 'dark';
    logoUrl?: string;
    logoFileId?: string;
  }
): Promise<ServiceResult<{ group: Group }>> {
  return invokeDomainOp<{ group: Group; message?: string }>(
    {
      action: 'update_group',
      group_id: groupId,
      name: patch.name,
      description: patch.description,
      theme: patch.theme,
      logo_url: patch.logoUrl,
      logo_file_id: patch.logoFileId,
    },
    'Impossible de modifier le groupe.'
  );
}

export async function deleteGroupInZenbase(
  groupId: string
): Promise<ServiceResult<{ deleted: boolean; groupId: string }>> {
  return invokeDomainOp<{ deleted: boolean; groupId: string; message?: string }>(
    {
      action: 'delete_group',
      group_id: groupId,
    },
    'Impossible de supprimer le groupe.'
  );
}

export async function ensureGroupInviteCodeInZenbase(
  groupId: string,
  regenerate = false
): Promise<ServiceResult<{ group: Group }>> {
  return invokeDomainOp<{ group: Group; message?: string }>(
    {
      action: 'ensure_invite_code',
      group_id: groupId,
      regenerate,
    },
    'Impossible de générer le lien d’invitation.'
  );
}

export interface GroupInvitePreview {
  group: Group;
  ownerName: string;
  activeMembersCount: number;
  alreadyMember: boolean;
  message?: string;
}

export async function getGroupByInviteCodeInZenbase(
  inviteCode: string
): Promise<ServiceResult<GroupInvitePreview>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour ouvrir ce lien d’invitation.',
    };
  }
  const res = await zb.functions.invoke<GroupInvitePreview>('round-domain-ops', {
    action: 'get_group_by_invite',
    invite_code: inviteCode,
  });
  if (res.error || !res.data?.group) {
    return {
      ok: false,
      error: extractFunctionError(
        res,
        'Ce lien d’invitation est invalide ou a expiré.'
      ),
    };
  }
  return { ok: true, data: res.data };
}

export async function joinGroupByInviteCodeInZenbase(
  inviteCode: string
): Promise<
  ServiceResult<{
    group: Group;
    membership: GroupMember;
    alreadyMember: boolean;
  }>
> {
  return invokeDomainOp<{
    group: Group;
    membership: GroupMember;
    alreadyMember: boolean;
    message?: string;
  }>(
    {
      action: 'join_group_by_invite',
      invite_code: inviteCode,
    },
    'Impossible de rejoindre ce groupe.'
  );
}

/* ==================== ADHÉSIONS & INVITATIONS ==================== */
export async function inviteMemberInZenbase(
  groupId: string,
  userId: string
): Promise<ServiceResult<{ membership: GroupMember }>> {
  return invokeDomainOp<{ membership: GroupMember; message?: string }>(
    {
      action: 'invite_member',
      group_id: groupId,
      user_id: userId,
    },
    'Impossible d’inviter ce membre.'
  );
}

export async function cancelInvitationInZenbase(
  membershipId: string
): Promise<ServiceResult<{ cancelled: boolean; membershipId: string }>> {
  return invokeDomainOp<{
    cancelled: boolean;
    membershipId: string;
    message?: string;
  }>(
    {
      action: 'cancel_invitation',
      membership_id: membershipId,
    },
    'Impossible d’annuler cette invitation.'
  );
}

export async function removeMemberInZenbase(
  membershipId: string
): Promise<ServiceResult<{ membership: GroupMember }>> {
  return invokeDomainOp<{ membership: GroupMember; message?: string }>(
    {
      action: 'remove_member',
      membership_id: membershipId,
    },
    'Impossible de retirer ce membre.'
  );
}

export async function respondToInvitationInZenbase(
  membershipId: string,
  accept: boolean
): Promise<ServiceResult<{ membership: GroupMember }>> {
  return invokeDomainOp<{ membership: GroupMember; message?: string }>(
    {
      action: 'respond_invitation',
      membership_id: membershipId,
      accept,
    },
    'Impossible de répondre à cette invitation.'
  );
}

export async function leaveGroupInZenbase(
  groupId: string
): Promise<ServiceResult<{ membership: GroupMember }>> {
  return invokeDomainOp<{ membership: GroupMember; message?: string }>(
    {
      action: 'leave_group',
      group_id: groupId,
    },
    'Impossible de quitter ce groupe.'
  );
}

/* ==================== FICHES DE COTISATION ==================== */
export async function createSheetInZenbase(input: {
  title: string;
  description: string;
  visibility: SheetVisibility;
  groupId: string;
  currency: Currency;
  amountType: AmountType;
  fixedAmount: number | null;
  targetAmount: number | null;
  isMandatory: boolean;
  expiresAt: string | null;
  asDraft?: boolean;
  imageUrl?: string;
  imageFileId?: string;
}): Promise<ServiceResult<{ sheet: ContributionSheet }>> {
  return invokeDomainOp<{ sheet: ContributionSheet; message?: string }>(
    {
      action: 'create_sheet',
      title: input.title,
      description: input.description,
      visibility: input.visibility,
      group_id: input.groupId,
      currency: input.currency,
      amount_type: input.amountType,
      fixed_amount: input.fixedAmount ?? 0,
      target_amount: input.targetAmount ?? 0,
      is_mandatory: input.isMandatory,
      expires_at: input.expiresAt ?? '',
      as_draft: Boolean(input.asDraft),
      image_url: input.imageUrl ?? '',
      image_file_id: input.imageFileId ?? '',
    },
    'Impossible de créer la fiche.'
  );
}

export async function publishSheetInZenbase(
  sheetId: string
): Promise<ServiceResult<{ sheet: ContributionSheet }>> {
  return invokeDomainOp<{ sheet: ContributionSheet; message?: string }>(
    {
      action: 'publish_sheet',
      sheet_id: sheetId,
    },
    'Impossible de publier la fiche.'
  );
}

export async function updateSheetInZenbase(
  sheetId: string,
  patch: {
    title?: string;
    description?: string;
    targetAmount?: number | null;
    expiresAt?: string | null;
    imageUrl?: string;
    imageFileId?: string;
  }
): Promise<ServiceResult<{ sheet: ContributionSheet; resetToPending: boolean }>> {
  return invokeDomainOp<{
    sheet: ContributionSheet;
    resetToPending: boolean;
    message?: string;
  }>(
    {
      action: 'update_sheet',
      sheet_id: sheetId,
      title: patch.title,
      description: patch.description,
      target_amount: patch.targetAmount,
      expires_at: patch.expiresAt,
      image_url: patch.imageUrl,
      image_file_id: patch.imageFileId,
    },
    'Impossible de modifier la fiche.'
  );
}

export async function closeSheetInZenbase(
  sheetId: string
): Promise<ServiceResult<{ sheet: ContributionSheet }>> {
  return invokeDomainOp<{ sheet: ContributionSheet; message?: string }>(
    {
      action: 'close_sheet',
      sheet_id: sheetId,
    },
    'Impossible de clôturer la fiche.'
  );
}

export async function deleteSheetInZenbase(
  sheetId: string
): Promise<ServiceResult<{ deleted: boolean; sheetId: string }>> {
  return invokeDomainOp<{ deleted: boolean; sheetId: string; message?: string }>(
    {
      action: 'delete_sheet',
      sheet_id: sheetId,
    },
    'Impossible de supprimer la fiche.'
  );
}

export async function moderateSheetInZenbase(
  sheetId: string,
  approve: boolean,
  rejectionReason?: string
): Promise<ServiceResult<{ sheet: ContributionSheet }>> {
  return invokeDomainOp<{ sheet: ContributionSheet; message?: string }>(
    {
      action: 'moderate_sheet',
      sheet_id: sheetId,
      approve,
      rejection_reason: rejectionReason ?? '',
    },
    'Impossible de modérer cette fiche.'
  );
}

/* ==================== DÉCAISSEMENTS (5 STATUTS) ==================== */
export async function requestWithdrawalInZenbase(input: {
  groupId: string;
  sheetId?: string | null;
  amount: number;
  currency: Currency;
  destinationPhone: string;
  operator: MobileOperator;
}): Promise<ServiceResult<{ withdrawal: WithdrawalRequest }>> {
  return invokeDomainOp<{ withdrawal: WithdrawalRequest; message?: string }>(
    {
      action: 'request_withdrawal',
      group_id: input.groupId,
      sheet_id: input.sheetId ?? '',
      amount: input.amount,
      currency: input.currency,
      destination_phone: input.destinationPhone,
      operator: input.operator,
    },
    'Impossible d’envoyer la demande de retrait.'
  );
}

export async function cancelWithdrawalInZenbase(
  withdrawalId: string
): Promise<ServiceResult<{ withdrawal: WithdrawalRequest }>> {
  return invokeDomainOp<{ withdrawal: WithdrawalRequest; message?: string }>(
    {
      action: 'cancel_withdrawal',
      withdrawal_id: withdrawalId,
    },
    'Impossible d’annuler cette demande de retrait.'
  );
}

export async function startWithdrawalProcessingInZenbase(
  withdrawalId: string
): Promise<ServiceResult<{ withdrawal: WithdrawalRequest }>> {
  return invokeDomainOp<{ withdrawal: WithdrawalRequest; message?: string }>(
    {
      action: 'start_withdrawal_processing',
      withdrawal_id: withdrawalId,
    },
    'Impossible de démarrer le traitement de ce décaissement.'
  );
}

export async function completeWithdrawalInZenbase(
  withdrawalId: string
): Promise<ServiceResult<{ withdrawal: WithdrawalRequest }>> {
  return invokeDomainOp<{ withdrawal: WithdrawalRequest; message?: string }>(
    {
      action: 'complete_withdrawal',
      withdrawal_id: withdrawalId,
    },
    'Impossible de valider ce décaissement.'
  );
}

export async function rejectWithdrawalInZenbase(
  withdrawalId: string,
  rejectionReason: string
): Promise<ServiceResult<{ withdrawal: WithdrawalRequest }>> {
  return invokeDomainOp<{ withdrawal: WithdrawalRequest; message?: string }>(
    {
      action: 'reject_withdrawal',
      withdrawal_id: withdrawalId,
      rejection_reason: rejectionReason,
    },
    'Impossible de rejeter cette demande de retrait.'
  );
}

/* ==================== NOTIFICATIONS ==================== */
export async function markNotificationReadInZenbase(
  notificationId: string
): Promise<ServiceResult<{ notification: AppNotification }>> {
  return invokeDomainOp<{ notification: AppNotification; message?: string }>(
    {
      action: 'mark_notification_read',
      notification_id: notificationId,
    },
    'Impossible de marquer la notification comme lue.'
  );
}

export async function markAllNotificationsReadInZenbase(): Promise<
  ServiceResult<{ ok: boolean; readAt: string }>
> {
  return invokeDomainOp<{ ok: boolean; readAt: string; message?: string }>(
    {
      action: 'mark_all_notifications_read',
    },
    'Impossible de marquer toutes les notifications comme lues.'
  );
}

/* ==================== REALTIME ==================== */
export function subscribeUserEvents(
  userId: string,
  onEvent: () => void
): () => void {
  if (isBrowserOffline() || !zb.auth.isAuthenticated()) {
    return () => undefined;
  }
  let unsubscribed = false;
  const channel = zb.realtime.channel(`broadcast:user-${userId}`);
  const paymentsChannel = zb.realtime.channel('broadcast:payments');
  const trigger = () => {
    if (!unsubscribed) onEvent();
  };
  channel.onBroadcast('group_invite', trigger);
  channel.onBroadcast('sheet_moderation', trigger);
  channel.onBroadcast('withdrawal_update', trigger);
  paymentsChannel.onBroadcast('payment_confirmed', trigger);
  paymentsChannel.onBroadcast('sheet_published', trigger);

  void channel.subscribe().catch(() => undefined);
  void paymentsChannel.subscribe().catch(() => undefined);

  return () => {
    unsubscribed = true;
    channel.unsubscribe();
    paymentsChannel.unsubscribe();
  };
}
