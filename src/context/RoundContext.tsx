import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createDefaultSiteSettings,
  createEmptyRoundState,
} from '../data/defaultSiteSettings';
import {
  idbGetAppState,
  idbGetPendingMutations,
  idbSaveAppState,
  purgeLegacyLocalStorage,
} from '../lib/indexedDb';
import {
  assignGroupAdminInZenbase,
  cancelInvitationInZenbase,
  cancelWithdrawalInZenbase,
  closeSheetInZenbase,
  createGroupInZenbase,
  createSheetInZenbase,
  deleteGroupInZenbase,
  deleteSheetInZenbase,
  ensureGroupInviteCodeInZenbase,
  fetchDomainCollections,
  inviteMemberInZenbase,
  joinGroupByInviteCodeInZenbase,
  leaveGroupInZenbase,
  markAllNotificationsReadInZenbase,
  markNotificationReadInZenbase,
  moderateSheetInZenbase,
  publishSheetInZenbase,
  rejectWithdrawalInZenbase,
  removeMemberInZenbase,
  requestWithdrawalInZenbase,
  respondToInvitationInZenbase,
  startWithdrawalProcessingInZenbase,
  subscribeUserEvents,
  updateGroupInZenbase,
  updateSheetInZenbase,
} from '../services/domainService';
import {
  DEFAULT_GATEWAY_CONFIG,
  executeB2CPayoutInZenbase,
  fetchGatewayConfig,
  forwardPaymentCallbackInZenbase,
  initiateCardPaymentInZenbase,
  initiateMobileMoneyPaymentInZenbase,
  verifyPaymentInZenbase,
} from '../services/paymentService';
import {
  adminResetUserPasswordInZenbase,
  adminSetUserStatusInZenbase,
  adminUpdateUserEmailInZenbase,
  adminUpdateUserRoleInZenbase,
  changeOwnPasswordInZenbase,
  confirmZenbasePasswordReset,
  fetchAllProfiles,
  flushOfflineMutations,
  registerWithZenbase,
  requestZenbasePasswordReset,
  restoreZenbaseSession,
  signInWithZenbase,
  signOutFromZenbase,
  updateOwnZenbaseProfile,
  uploadProfileAvatarToZenbase,
} from '../services/userAuthService';
import {
  disablePushNotifications,
  enablePushNotifications,
  getBrowserPushPermission,
  getStoredPushEnabled,
  getStoredPushToken,
  isPushSupportedInBrowser,
  startPushMessageListener,
  syncPushSubscription,
  type BrowserPushPermission,
} from '../services/pushService';
import {
  AboutSettings,
  AmountType,
  AppNotification,
  CardBrand,
  ContactMessage,
  ContactSettings,
  Contribution,
  ContributionSheet,
  Currency,
  GatewayConfig,
  Group,
  GroupMember,
  LedgerEntry,
  MobileOperator,
  RoundState,
  SheetVisibility,
  SheetWallet,
  User,
  UserRole,
  WithdrawalRequest,
} from '../types/round';
import { detectOperator, generateUuid, isExpired } from '../utils/format';

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
  queuedOffline?: boolean;
}

export interface CreateSheetInput {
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
}

export interface InitiatePaymentInput {
  sheetId: string;
  amount: number;
  phone: string;
  operatorOverride?: MobileOperator;
  contributorName?: string;
  customerEmail?: string;
  isAnonymous?: boolean;
}

export interface InitiateCardPaymentInput {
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
}

interface RoundContextValue {
  state: RoundState;
  gatewayConfig: GatewayConfig;
  currentUser: User | null;
  isSuperAdmin: boolean;
  managedGroups: Group[];
  isGroupAdmin: boolean;
  isGroupAdminOf: (groupId: string) => boolean;
  unreadNotificationsCount: number;
  authReady: boolean;
  isDomainLoading: boolean;
  pendingSyncCount: number;
  pushSupported: boolean;
  pushPermission: BrowserPushPermission;
  pushEnabled: boolean;
  pushBusy: boolean;
  enablePush: () => Promise<ActionResult>;
  disablePush: () => Promise<ActionResult>;
  refreshUsers: () => Promise<void>;
  refreshDomainData: () => Promise<void>;
  logout: () => Promise<void>;
  loginWithCredentials: (input: {
    method: 'phone' | 'email';
    identifier: string;
    password: string;
  }) => Promise<ActionResult<User>>;
  registerMember: (input: {
    name: string;
    email?: string;
    phone?: string;
    password?: string;
    address?: string;
  }) => Promise<ActionResult<User>>;
  requestPasswordReset: (input: {
    method: 'phone' | 'email';
    identifier: string;
  }) => Promise<ActionResult<{ authEmail: string; maskedTarget: string }>>;
  resetPassword: (input: {
    authEmail: string;
    code: string;
    newPassword: string;
  }) => Promise<ActionResult>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<ActionResult>;
  updateProfile: (patch: {
    name: string;
    email: string;
    phone: string;
    address?: string;
  }) => Promise<ActionResult>;
  updateUserPreferences: (prefs: {
    notifInvites?: boolean;
    hideAmounts?: boolean;
  }) => Promise<ActionResult>;
  uploadAvatar: (compressedFile: File) => Promise<ActionResult<User>>;
  createGroup: (input: {
    name: string;
    ownerId: string;
  }) => Promise<ActionResult<{ group: Group }>>;
  assignGroupAdmin: (
    groupId: string,
    ownerId: string
  ) => Promise<ActionResult<Group>>;
  updateGroup: (
    groupId: string,
    patch: {
      name?: string;
      description?: string;
      theme?: 'lime' | 'dark';
      logoUrl?: string;
      logoFileId?: string;
    }
  ) => Promise<ActionResult<Group>>;
  deleteGroup: (groupId: string) => Promise<ActionResult>;
  ensureGroupInviteCode: (
    groupId: string,
    regenerate?: boolean
  ) => Promise<ActionResult<Group>>;
  joinGroupByInviteCode: (
    inviteCode: string
  ) => Promise<ActionResult<{ group: Group; alreadyMember: boolean }>>;
  inviteMemberToGroup: (
    groupId: string,
    userId: string
  ) => Promise<ActionResult>;
  cancelInvitation: (membershipId: string) => Promise<ActionResult>;
  removeMemberFromGroup: (membershipId: string) => Promise<ActionResult>;
  respondToInvitation: (
    membershipId: string,
    accept: boolean
  ) => Promise<ActionResult>;
  leaveGroup: (groupId: string) => Promise<ActionResult>;
  createSheet: (
    input: CreateSheetInput
  ) => Promise<ActionResult<ContributionSheet>>;
  publishDraftSheet: (sheetId: string) => Promise<ActionResult>;
  updateSheet: (
    sheetId: string,
    patch: {
      title?: string;
      description?: string;
      targetAmount?: number | null;
      expiresAt?: string | null;
      imageUrl?: string;
      imageFileId?: string;
    }
  ) => Promise<ActionResult<{ resetToPending: boolean }>>;
  closeSheet: (sheetId: string) => Promise<ActionResult>;
  deleteSheet: (sheetId: string) => Promise<ActionResult>;
  moderatePublicSheet: (
    sheetId: string,
    approve: boolean,
    rejectionReason?: string
  ) => Promise<ActionResult>;
  initiatePayment: (
    input: InitiatePaymentInput
  ) => Promise<
    ActionResult<{
      contribution: Contribution;
      gatewayStatus: 'pending' | 'completed' | 'failed';
      message?: string;
    }>
  >;
  initiateCardPayment: (
    input: InitiateCardPaymentInput
  ) => Promise<
    ActionResult<{
      contribution: Contribution;
      checkoutUrl?: string | null;
      message?: string;
    }>
  >;
  verifyPayment: (
    txRef: string
  ) => Promise<
    ActionResult<{
      alreadyProcessed: boolean;
      outcome: 'pending' | 'completed' | 'failed';
      contribution: Contribution;
      message?: string;
    }>
  >;
  processPaymentCallback: (params: {
    transactionRefId: string;
    status?: string;
    operatorRefId?: string;
    description?: string;
  }) => Promise<
    ActionResult<{
      outcome: 'pending' | 'completed' | 'failed';
      contribution: Contribution;
      message?: string;
    }>
  >;
  requestWithdrawal: (input: {
    groupId: string;
    sheetId?: string | null;
    amount: number;
    currency: Currency;
    destinationPhone: string;
    operatorOverride?: MobileOperator;
  }) => Promise<ActionResult<WithdrawalRequest>>;
  cancelWithdrawal: (
    withdrawalId: string
  ) => Promise<ActionResult<WithdrawalRequest>>;
  startWithdrawalProcessing: (
    withdrawalId: string
  ) => Promise<ActionResult<WithdrawalRequest>>;
  completeWithdrawal: (
    withdrawalId: string
  ) => Promise<ActionResult<WithdrawalRequest>>;
  rejectWithdrawal: (
    withdrawalId: string,
    rejectionReason: string
  ) => Promise<ActionResult<WithdrawalRequest>>;
  markNotificationRead: (notificationId: string) => Promise<ActionResult>;
  markAllNotificationsRead: () => Promise<ActionResult>;
  updateUserRole: (userId: string, role: UserRole) => Promise<ActionResult>;
  toggleUserStatus: (userId: string) => Promise<ActionResult>;
  adminResetUserPassword: (
    userId: string,
    options: { mode: 'direct' | 'email'; newPassword?: string }
  ) => Promise<ActionResult<{ message: string }>>;
  adminUpdateUserEmail: (
    userId: string,
    email: string
  ) => Promise<ActionResult<{ user: User; message?: string }>>;
  updateContactSettings: (settings: ContactSettings) => ActionResult;
  updateAboutSettings: (settings: AboutSettings) => ActionResult;
  submitContactMessage: (input: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) => ActionResult<ContactMessage>;
}

const RoundContext = createContext<RoundContextValue | null>(null);

function normalizeHydratedState(parsed: Partial<RoundState> | null): RoundState {
  const empty = createEmptyRoundState();
  if (!parsed) return empty;

  const defaultSettings = createDefaultSiteSettings();
  return {
    ...empty,
    ...parsed,
    users: Array.isArray(parsed.users)
      ? parsed.users.map((u) => ({
          ...u,
          role:
            (u.role as string) === 'super_admin' ||
            (u.role as string) === 'admin'
              ? 'super_admin'
              : 'member',
        }))
      : [],
    groups: Array.isArray(parsed.groups) ? parsed.groups : [],
    groupMembers: Array.isArray(parsed.groupMembers)
      ? parsed.groupMembers.map((m) => ({
          ...m,
          role: m.role === 'group_admin' ? 'group_admin' : 'member',
        }))
      : [],
    sheets: Array.isArray(parsed.sheets) ? parsed.sheets : [],
    contributions: Array.isArray(parsed.contributions)
      ? parsed.contributions
      : [],
    wallets: parsed.wallets ?? {},
    ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
    withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
    notifications: Array.isArray(parsed.notifications)
      ? parsed.notifications
      : [],
    siteSettings: {
      contact: {
        ...defaultSettings.contact,
        ...(parsed.siteSettings?.contact ?? {}),
      },
      about: {
        ...defaultSettings.about,
        ...(parsed.siteSettings?.about ?? {}),
      },
    },
    contactMessages: Array.isArray(parsed.contactMessages)
      ? parsed.contactMessages
      : [],
  };
}

function upsertUserInList(users: User[], nextUser: User): User[] {
  const exists = users.some((u) => u.id === nextUser.id);
  if (exists) {
    return users.map((u) => (u.id === nextUser.id ? nextUser : u));
  }
  return [nextUser, ...users];
}

function mergeMemberships(
  existing: GroupMember[],
  incoming: GroupMember[]
): GroupMember[] {
  const map = new Map(existing.map((m) => [m.id, m]));
  for (const m of incoming) {
    map.set(m.id, m);
  }
  return Array.from(map.values());
}

function ensureWalletsForSheets(
  existingWallets: RoundState['wallets'],
  sheets: ContributionSheet[]
): RoundState['wallets'] {
  const next = { ...existingWallets };
  for (const s of sheets) {
    if (!next[s.id]) {
      next[s.id] = {
        sheetId: s.id,
        currency: s.currency,
        grossCollected: 0,
        feesTotal: 0,
        netBalance: 0,
        totalWithdrawn: 0,
      };
    }
  }
  return next;
}

export const RoundProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<RoundState>(() => createEmptyRoundState());
  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfig>(
    DEFAULT_GATEWAY_CONFIG
  );
  const [authReady, setAuthReady] = useState(false);
  const [isDomainLoading, setIsDomainLoading] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [pushSupported] = useState(() => isPushSupportedInBrowser());
  const [pushPermission, setPushPermission] = useState<BrowserPushPermission>(
    () => getBrowserPushPermission()
  );
  const [pushEnabled, setPushEnabled] = useState<boolean>(
    () => getStoredPushEnabled() && getBrowserPushPermission() === 'granted'
  );
  const [pushBusy, setPushBusy] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(() =>
    getStoredPushToken()
  );
  const hydratedRef = useRef(false);

  const applyDomainSnapshot = useCallback(
    (domain: {
      groups: Group[];
      groupMembers: GroupMember[];
      sheets: ContributionSheet[];
      contributions: Contribution[];
      wallets: Record<string, SheetWallet>;
      ledger: LedgerEntry[];
      withdrawals: WithdrawalRequest[];
      notifications: AppNotification[];
    }) => {
      setState((prev) => ({
        ...prev,
        groups: domain.groups,
        groupMembers: domain.groupMembers,
        sheets: domain.sheets,
        contributions: domain.contributions,
        ledger: domain.ledger,
        withdrawals: domain.withdrawals,
        notifications: domain.notifications,
        wallets: ensureWalletsForSheets(domain.wallets, domain.sheets),
      }));
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function hydrateOfflineAndSession() {
      purgeLegacyLocalStorage();

      const [cachedState, restored, pendingMuts] = await Promise.all([
        idbGetAppState(),
        restoreZenbaseSession(),
        idbGetPendingMutations(),
      ]);

      if (!active) return;

      const baseState = normalizeHydratedState(cachedState);
      let nextUsers = baseState.users;

      if (restored.profiles && restored.profiles.length > 0) {
        nextUsers = restored.profiles;
      } else if (restored.user) {
        nextUsers = upsertUserInList(baseState.users, restored.user);
      }

      let nextGroups = baseState.groups;
      let nextGroupMembers = baseState.groupMembers;
      let nextSheets = baseState.sheets;
      let nextContributions = baseState.contributions;
      let nextLedger = baseState.ledger;
      let nextWithdrawals = baseState.withdrawals;
      let nextNotifications = baseState.notifications;
      let nextWallets = baseState.wallets;

      if (!restored.offline) {
        const [domainRes, gwRes] = await Promise.all([
          fetchDomainCollections(Boolean(restored.user)),
          fetchGatewayConfig(),
        ]);
        if (!active) return;
        if (gwRes.ok && gwRes.data) {
          setGatewayConfig(gwRes.data);
        }
        if (domainRes.ok && domainRes.data) {
          nextGroups = domainRes.data.groups;
          nextGroupMembers = domainRes.data.groupMembers;
          nextSheets = domainRes.data.sheets;
          nextContributions = domainRes.data.contributions;
          nextLedger = domainRes.data.ledger;
          nextWithdrawals = domainRes.data.withdrawals;
          nextNotifications = domainRes.data.notifications;
          nextWallets = ensureWalletsForSheets(
            domainRes.data.wallets,
            nextSheets
          );
        }
      }

      setState({
        ...baseState,
        currentUserId: restored.user ? restored.user.id : null,
        users: nextUsers,
        groups: nextGroups,
        groupMembers: nextGroupMembers,
        sheets: nextSheets,
        contributions: nextContributions,
        ledger: nextLedger,
        withdrawals: nextWithdrawals,
        notifications: nextNotifications,
        wallets: nextWallets,
      });
      setPendingSyncCount(pendingMuts.length);
      hydratedRef.current = true;
      setAuthReady(true);

      if (!restored.offline && restored.user && pendingMuts.length > 0) {
        const flushed = await flushOfflineMutations();
        if (!active) return;
        setPendingSyncCount(flushed.remainingCount);
        if (flushed.syncedCount > 0) {
          const fresh = await fetchAllProfiles();
          if (active && fresh.ok && fresh.data && fresh.data.length > 0) {
            setState((prev) => ({ ...prev, users: fresh.data! }));
          }
        }
      }
    }

    void hydrateOfflineAndSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    void idbSaveAppState(state);
  }, [state]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const isSuperAdmin = currentUser?.role === 'super_admin';

  const managedGroupIdSet = useMemo(() => {
    if (!currentUser) return new Set<string>();
    const ids = new Set<string>();
    for (const m of state.groupMembers) {
      if (
        m.userId === currentUser.id &&
        m.status === 'active' &&
        m.role === 'group_admin'
      ) {
        ids.add(m.groupId);
      }
    }
    return ids;
  }, [currentUser, state.groupMembers]);

  const managedGroups = useMemo(
    () => state.groups.filter((g) => managedGroupIdSet.has(g.id)),
    [state.groups, managedGroupIdSet]
  );

  const isGroupAdmin = managedGroups.length > 0;

  const isGroupAdminOf = useCallback(
    (groupId: string) => managedGroupIdSet.has(groupId),
    [managedGroupIdSet]
  );

  const unreadNotificationsCount = useMemo(() => {
    if (!currentUser) return 0;
    const unreadNotifs = state.notifications.filter(
      (n) => n.userId === currentUser.id && !n.readAt
    ).length;
    const pendingInvitesWithoutNotif = state.groupMembers.filter(
      (m) =>
        m.userId === currentUser.id &&
        m.status === 'invited' &&
        !state.notifications.some(
          (n) => n.inviteId === m.id && !n.readAt
        )
    ).length;
    return unreadNotifs + pendingInvitesWithoutNotif;
  }, [currentUser, state.notifications, state.groupMembers]);

  const refreshUsers = useCallback(async () => {
    const res = await fetchAllProfiles();
    if (res.ok && res.data && res.data.length > 0) {
      setState((prev) => ({
        ...prev,
        users: res.data!,
      }));
    }
  }, []);

  const refreshDomainData = useCallback(async () => {
    setIsDomainLoading(true);
    try {
      const res = await fetchDomainCollections(Boolean(state.currentUserId));
      if (res.ok && res.data) {
        applyDomainSnapshot(res.data);
      }
    } finally {
      setIsDomainLoading(false);
    }
  }, [state.currentUserId, applyDomainSnapshot]);

  useEffect(() => {
    const handleOnline = async () => {
      const flushed = await flushOfflineMutations();
      setPendingSyncCount(flushed.remainingCount);
      await Promise.all([refreshUsers(), refreshDomainData()]);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void Promise.all([refreshUsers(), refreshDomainData()]);
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshUsers, refreshDomainData]);

  useEffect(() => {
    if (!currentUser) return;
    const unsubscribe = subscribeUserEvents(currentUser.id, () => {
      void Promise.all([refreshUsers(), refreshDomainData()]);
    });
    return unsubscribe;
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

  // Liste triée des groupes actifs de l'utilisateur courant pour l'abonnement aux topics Push
  const activeGroupIds = useMemo(() => {
    if (!currentUser) return [];
    const ids = new Set<string>();
    for (const m of state.groupMembers) {
      if (m.userId === currentUser.id && m.status === 'active') {
        ids.add(m.groupId);
      }
    }
    return Array.from(ids).sort();
  }, [currentUser, state.groupMembers]);

  const activeGroupIdsKey = activeGroupIds.join(',');

  // Synchronisation automatique des topics Push (public_cagnottes + group_<id>) et du user_id
  // dès que l'utilisateur se connecte, se déconnecte ou rejoint/quitte un groupe.
  useEffect(() => {
    if (!authReady || !pushEnabled) return;
    let cancelled = false;
    void syncPushSubscription({
      activeGroupIds,
      userId: currentUser?.id ?? null,
    }).then((token) => {
      if (!cancelled && token) {
        setPushToken(token);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, pushEnabled, currentUser?.id, activeGroupIdsKey]);

  // Écoute live WebSocket/SSE + rejeu Store & Forward quand l'application est ouverte
  useEffect(() => {
    if (!authReady || !pushEnabled || !pushToken) return;
    let cleanup: (() => void) | null = null;
    let cancelled = false;

    void startPushMessageListener(pushToken, () => {
      void refreshDomainData();
    }).then((unsub) => {
      if (cancelled) {
        unsub();
      } else {
        cleanup = unsub;
      }
    });

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, [authReady, pushEnabled, pushToken, refreshDomainData]);

  const enablePush = useCallback(async (): Promise<ActionResult> => {
    setPushBusy(true);
    try {
      const res = await enablePushNotifications({
        activeGroupIds,
        userId: currentUser?.id ?? null,
      });
      setPushPermission(getBrowserPushPermission());

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’activer les notifications Push.',
        };
      }

      setPushToken(res.data.token);
      setPushEnabled(true);
      return { ok: true };
    } catch (err) {
      setPushPermission(getBrowserPushPermission());
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Erreur inattendue lors de l’activation des notifications Push.',
      };
    } finally {
      setPushBusy(false);
    }
  }, [activeGroupIds, currentUser?.id]);

  const disablePush = useCallback(async (): Promise<ActionResult> => {
    setPushBusy(true);
    try {
      await disablePushNotifications();
      setPushToken(null);
      setPushEnabled(false);
      setPushPermission(getBrowserPushPermission());
      return { ok: true };
    } finally {
      setPushBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutFromZenbase();
    const publicDomain = await fetchDomainCollections(false);
    setState((prev) => ({
      ...prev,
      currentUserId: null,
      groups: [],
      groupMembers: [],
      ledger: [],
      withdrawals: [],
      notifications: [],
      contributions:
        publicDomain.ok && publicDomain.data
          ? publicDomain.data.contributions
          : [],
      wallets:
        publicDomain.ok && publicDomain.data
          ? ensureWalletsForSheets(
              publicDomain.data.wallets,
              publicDomain.data.sheets
            )
          : {},
      sheets:
        publicDomain.ok && publicDomain.data
          ? publicDomain.data.sheets
          : prev.sheets.filter(
              (s) => s.visibility === 'public' && s.status === 'active'
            ),
    }));
  }, []);

  const loginWithCredentials = useCallback(
    async (input: {
      method: 'phone' | 'email';
      identifier: string;
      password: string;
    }): Promise<ActionResult<User>> => {
      const res = await signInWithZenbase(input);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error ?? 'Connexion impossible.' };
      }

      const { user } = res.data;
      setState((prev) => ({
        ...prev,
        currentUserId: user.id,
        users: upsertUserInList(prev.users, user),
      }));

      setIsDomainLoading(true);
      void Promise.all([fetchAllProfiles(), fetchDomainCollections(true)])
        .then(([profilesRes, domainRes]) => {
          setState((prev) => {
            const nextUsers =
              profilesRes.ok && profilesRes.data && profilesRes.data.length > 0
                ? profilesRes.data
                : prev.users;
            const nextSheets =
              domainRes.ok && domainRes.data
                ? domainRes.data.sheets
                : prev.sheets;
            return {
              ...prev,
              users: nextUsers,
              groups:
                domainRes.ok && domainRes.data
                  ? domainRes.data.groups
                  : prev.groups,
              groupMembers:
                domainRes.ok && domainRes.data
                  ? domainRes.data.groupMembers
                  : prev.groupMembers,
              sheets: nextSheets,
              withdrawals:
                domainRes.ok && domainRes.data
                  ? domainRes.data.withdrawals
                  : prev.withdrawals,
              notifications:
                domainRes.ok && domainRes.data
                  ? domainRes.data.notifications
                  : prev.notifications,
              wallets: ensureWalletsForSheets(prev.wallets, nextSheets),
            };
          });
        })
        .finally(() => setIsDomainLoading(false));

      return { ok: true, data: user };
    },
    []
  );

  const registerMember = useCallback(
    async (input: {
      name: string;
      email?: string;
      phone?: string;
      password?: string;
      address?: string;
    }): Promise<ActionResult<User>> => {
      const res = await registerWithZenbase(input);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de créer le compte.',
        };
      }

      const { user, profiles } = res.data;
      const domainRes = await fetchDomainCollections(true);

      setState((prev) => {
        const nextSheets =
          domainRes.ok && domainRes.data ? domainRes.data.sheets : prev.sheets;
        return {
          ...prev,
          currentUserId: user.id,
          users:
            profiles.length > 0 ? profiles : upsertUserInList(prev.users, user),
          groups:
            domainRes.ok && domainRes.data ? domainRes.data.groups : prev.groups,
          groupMembers:
            domainRes.ok && domainRes.data
              ? domainRes.data.groupMembers
              : prev.groupMembers,
          sheets: nextSheets,
          withdrawals:
            domainRes.ok && domainRes.data
              ? domainRes.data.withdrawals
              : prev.withdrawals,
          notifications:
            domainRes.ok && domainRes.data
              ? domainRes.data.notifications
              : prev.notifications,
          wallets: ensureWalletsForSheets(prev.wallets, nextSheets),
        };
      });

      return { ok: true, data: user };
    },
    []
  );

  const requestPasswordReset = useCallback(
    async (input: {
      method: 'phone' | 'email';
      identifier: string;
    }): Promise<ActionResult<{ authEmail: string; maskedTarget: string }>> => {
      return requestZenbasePasswordReset(input);
    },
    []
  );

  const resetPassword = useCallback(
    async (input: {
      authEmail: string;
      code: string;
      newPassword: string;
    }): Promise<ActionResult> => {
      return confirmZenbasePasswordReset(input);
    },
    []
  );

  const updateProfile = useCallback(
    async (patch: {
      name: string;
      email: string;
      phone: string;
      address?: string;
    }): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const name = patch.name.trim();
      const email = patch.email.trim();
      const phone = patch.phone.trim();
      const address =
        patch.address?.trim() ?? currentUser.address ?? 'Kinshasa, RDC';
      if (!name || !email || !phone) {
        return { ok: false, error: 'Tous les champs principaux sont requis.' };
      }

      const res = await updateOwnZenbaseProfile(currentUser.id, {
        name,
        email,
        phone,
        address,
      });

      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Erreur lors de la mise à jour.',
        };
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? (res.data ?? { ...u, name, email, phone, address })
            : u
        ),
      }));

      if (res.queuedOffline) {
        const pending = await idbGetPendingMutations();
        setPendingSyncCount(pending.length);
      }

      return { ok: true, queuedOffline: res.queuedOffline };
    },
    [currentUser]
  );

  const updateUserPreferences = useCallback(
    async (prefs: {
      notifInvites?: boolean;
      hideAmounts?: boolean;
    }): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };

      const res = await updateOwnZenbaseProfile(currentUser.id, prefs);
      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de sauvegarder vos préférences.',
        };
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? (res.data ?? {
                ...u,
                notifInvites: prefs.notifInvites ?? u.notifInvites,
                hideAmounts: prefs.hideAmounts ?? u.hideAmounts,
              })
            : u
        ),
      }));

      if (res.queuedOffline) {
        const pending = await idbGetPendingMutations();
        setPendingSyncCount(pending.length);
      }

      return { ok: true, queuedOffline: res.queuedOffline };
    },
    [currentUser]
  );

  const uploadAvatar = useCallback(
    async (compressedFile: File): Promise<ActionResult<User>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };

      const res = await uploadProfileAvatarToZenbase(
        currentUser.id,
        compressedFile,
        currentUser.avatarFileId
      );

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’enregistrer la photo de profil.',
        };
      }

      const updatedUser = res.data;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? updatedUser : u
        ),
      }));

      return { ok: true, data: updatedUser };
    },
    [currentUser]
  );

  /* ==================== GROUPES ==================== */
  const createGroup = useCallback(
    async (input: {
      name: string;
      ownerId: string;
    }): Promise<ActionResult<{ group: Group }>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error:
            'Seul le Super Administrateur peut créer un groupe et assigner son administrateur.',
        };
      }
      const name = input.name.trim();
      const ownerId = input.ownerId.trim();
      if (!name) {
        return { ok: false, error: 'Le nom du groupe est obligatoire.' };
      }
      if (!ownerId) {
        return {
          ok: false,
          error: 'Veuillez assigner un administrateur au groupe.',
        };
      }

      const res = await createGroupInZenbase({ name, ownerId });
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de créer le groupe.',
        };
      }

      const { group, membership } = res.data;
      setState((prev) => ({
        ...prev,
        groups: [group, ...prev.groups.filter((g) => g.id !== group.id)],
        groupMembers: mergeMemberships(prev.groupMembers, [membership]),
      }));
      return { ok: true, data: { group } };
    },
    [currentUser]
  );

  const assignGroupAdmin = useCallback(
    async (groupId: string, ownerId: string): Promise<ActionResult<Group>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      const res = await assignGroupAdminInZenbase(groupId, ownerId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error:
            res.error ?? 'Impossible de réassigner l’administrateur du groupe.',
        };
      }
      const { group, memberships } = res.data;
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => (g.id === groupId ? group : g)),
        groupMembers: mergeMemberships(prev.groupMembers, memberships),
      }));
      return { ok: true, data: group };
    },
    [currentUser]
  );

  const updateGroup = useCallback(
    async (
      groupId: string,
      patch: {
        name?: string;
        description?: string;
        theme?: 'lime' | 'dark';
        logoUrl?: string;
        logoFileId?: string;
      }
    ): Promise<ActionResult<Group>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      if (!isGroupAdminOf(groupId)) {
        return {
          ok: false,
          error:
            'Seul l’administrateur désigné de ce groupe peut le modifier.',
        };
      }

      const res = await updateGroupInZenbase(groupId, patch);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de modifier le groupe.',
        };
      }

      const updatedGroup = res.data.group;
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => (g.id === groupId ? updatedGroup : g)),
        sheets: prev.sheets.map((s) =>
          s.groupId === groupId ? { ...s, groupName: updatedGroup.name } : s
        ),
      }));
      return { ok: true, data: updatedGroup };
    },
    [currentUser, isGroupAdminOf]
  );

  const deleteGroup = useCallback(
    async (groupId: string): Promise<ActionResult> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Seul le Super Administrateur peut supprimer un groupe.',
        };
      }

      const res = await deleteGroupInZenbase(groupId);
      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de supprimer le groupe.',
        };
      }

      setState((prev) => ({
        ...prev,
        groups: prev.groups.filter((g) => g.id !== groupId),
        groupMembers: prev.groupMembers.filter((m) => m.groupId !== groupId),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const ensureGroupInviteCode = useCallback(
    async (
      groupId: string,
      regenerate = false
    ): Promise<ActionResult<Group>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await ensureGroupInviteCodeInZenbase(groupId, regenerate);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de générer le lien d’invitation.',
        };
      }
      const updatedGroup = res.data.group;
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => (g.id === groupId ? updatedGroup : g)),
      }));
      return { ok: true, data: updatedGroup };
    },
    [currentUser]
  );

  const joinGroupByInviteCode = useCallback(
    async (
      inviteCode: string
    ): Promise<ActionResult<{ group: Group; alreadyMember: boolean }>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await joinGroupByInviteCodeInZenbase(inviteCode);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de rejoindre ce groupe.',
        };
      }
      const { group, membership, alreadyMember } = res.data;
      setState((prev) => ({
        ...prev,
        groups: [group, ...prev.groups.filter((g) => g.id !== group.id)],
        groupMembers: mergeMemberships(prev.groupMembers, [membership]),
      }));
      return { ok: true, data: { group, alreadyMember } };
    },
    [currentUser]
  );

  const inviteMemberToGroup = useCallback(
    async (groupId: string, userId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      if (!isGroupAdminOf(groupId)) {
        return {
          ok: false,
          error:
            'Seul l’administrateur de ce groupe peut inviter des membres.',
        };
      }

      const res = await inviteMemberInZenbase(groupId, userId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’inviter ce membre.',
        };
      }

      setState((prev) => ({
        ...prev,
        groupMembers: mergeMemberships(prev.groupMembers, [
          res.data!.membership,
        ]),
      }));
      return { ok: true };
    },
    [currentUser, isGroupAdminOf]
  );

  const cancelInvitation = useCallback(
    async (membershipId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await cancelInvitationInZenbase(membershipId);
      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’annuler cette invitation.',
        };
      }
      setState((prev) => ({
        ...prev,
        groupMembers: prev.groupMembers.filter((m) => m.id !== membershipId),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const removeMemberFromGroup = useCallback(
    async (membershipId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await removeMemberInZenbase(membershipId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de retirer ce membre.',
        };
      }
      const updated = res.data.membership;
      setState((prev) => ({
        ...prev,
        groupMembers: prev.groupMembers.map((m) =>
          m.id === membershipId ? updated : m
        ),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const respondToInvitation = useCallback(
    async (membershipId: string, accept: boolean): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await respondToInvitationInZenbase(membershipId, accept);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de répondre à cette invitation.',
        };
      }
      const updated = res.data.membership;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        groupMembers: prev.groupMembers.map((m) =>
          m.id === membershipId ? updated : m
        ),
        notifications: prev.notifications.map((n) =>
          n.inviteId === membershipId ? { ...n, readAt: n.readAt ?? now } : n
        ),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const leaveGroup = useCallback(
    async (groupId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      if (isGroupAdminOf(groupId)) {
        return {
          ok: false,
          error:
            'L’administrateur principal du groupe ne peut pas le quitter avant réassignation par le Super Administrateur.',
        };
      }

      const unpaidMandatory = state.sheets.find((s) => {
        if (
          s.groupId !== groupId ||
          !s.isMandatory ||
          s.status !== 'active' ||
          isExpired(s.expiresAt)
        ) {
          return false;
        }
        const paid = state.contributions.some(
          (c) =>
            c.sheetId === s.id &&
            c.userId === currentUser.id &&
            c.paymentStatus === 'completed'
        );
        return !paid;
      });

      if (unpaidMandatory) {
        return {
          ok: false,
          error: `Impossible de quitter : vous avez une cotisation obligatoire impayée (« ${unpaidMandatory.title} »).`,
        };
      }

      const res = await leaveGroupInZenbase(groupId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de quitter ce groupe.',
        };
      }

      const updated = res.data.membership;
      setState((prev) => ({
        ...prev,
        groupMembers: prev.groupMembers.map((m) =>
          m.id === updated.id ? updated : m
        ),
      }));
      return { ok: true };
    },
    [currentUser, isGroupAdminOf, state.sheets, state.contributions]
  );

  /* ==================== FICHES DE COTISATION ==================== */
  const createSheet = useCallback(
    async (
      input: CreateSheetInput
    ): Promise<ActionResult<ContributionSheet>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      if (!input.groupId || !isGroupAdminOf(input.groupId)) {
        return {
          ok: false,
          error:
            'Sélectionnez un groupe dont vous êtes administrateur (toute fiche appartient à un groupe).',
        };
      }
      if (!input.title.trim() || !input.description.trim()) {
        return {
          ok: false,
          error: 'Titre et description sont obligatoires.',
        };
      }
      const effectiveAmountType: AmountType =
        input.visibility === 'public' ? 'flexible' : input.amountType;
      const effectiveFixedAmount =
        effectiveAmountType === 'fixed' ? input.fixedAmount : null;

      if (
        effectiveAmountType === 'fixed' &&
        (!effectiveFixedAmount || effectiveFixedAmount <= 0)
      ) {
        return {
          ok: false,
          error: 'Veuillez indiquer un montant fixe valide.',
        };
      }

      const res = await createSheetInZenbase({
        title: input.title.trim(),
        description: input.description.trim(),
        visibility: input.visibility,
        groupId: input.groupId,
        currency: input.currency,
        amountType: effectiveAmountType,
        fixedAmount: effectiveFixedAmount,
        targetAmount:
          input.targetAmount && input.targetAmount > 0
            ? input.targetAmount
            : null,
        isMandatory:
          input.visibility === 'public' ? false : Boolean(input.isMandatory),
        expiresAt: input.expiresAt,
        asDraft: input.asDraft,
        imageUrl: input.imageUrl,
        imageFileId: input.imageFileId,
      });

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de créer la fiche.',
        };
      }

      const sheet = res.data.sheet;
      setState((prev) => ({
        ...prev,
        sheets: [sheet, ...prev.sheets.filter((s) => s.id !== sheet.id)],
        wallets: ensureWalletsForSheets(prev.wallets, [sheet]),
      }));
      return { ok: true, data: sheet };
    },
    [currentUser, isGroupAdminOf]
  );

  const publishDraftSheet = useCallback(
    async (sheetId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await publishSheetInZenbase(sheetId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de publier la fiche.',
        };
      }
      const updated = res.data.sheet;
      setState((prev) => ({
        ...prev,
        sheets: prev.sheets.map((s) => (s.id === sheetId ? updated : s)),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const updateSheet = useCallback(
    async (
      sheetId: string,
      patch: {
        title?: string;
        description?: string;
        targetAmount?: number | null;
        expiresAt?: string | null;
        imageUrl?: string;
        imageFileId?: string;
      }
    ): Promise<ActionResult<{ resetToPending: boolean }>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await updateSheetInZenbase(sheetId, patch);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de modifier la fiche.',
        };
      }
      const { sheet: updated, resetToPending } = res.data;
      setState((prev) => ({
        ...prev,
        sheets: prev.sheets.map((s) => (s.id === sheetId ? updated : s)),
      }));
      return { ok: true, data: { resetToPending } };
    },
    [currentUser]
  );

  const closeSheet = useCallback(
    async (sheetId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await closeSheetInZenbase(sheetId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de clôturer la fiche.',
        };
      }
      const updated = res.data.sheet;
      setState((prev) => ({
        ...prev,
        sheets: prev.sheets.map((s) => (s.id === sheetId ? updated : s)),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const deleteSheet = useCallback(
    async (sheetId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await deleteSheetInZenbase(sheetId);
      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de supprimer la fiche.',
        };
      }
      setState((prev) => ({
        ...prev,
        sheets: prev.sheets.filter((s) => s.id !== sheetId),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const moderatePublicSheet = useCallback(
    async (
      sheetId: string,
      approve: boolean,
      rejectionReason?: string
    ): Promise<ActionResult> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      if (!approve && (!rejectionReason || !rejectionReason.trim())) {
        return { ok: false, error: 'Un motif de rejet est obligatoire.' };
      }

      const res = await moderateSheetInZenbase(sheetId, approve, rejectionReason);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de modérer cette fiche.',
        };
      }
      const updated = res.data.sheet;
      setState((prev) => ({
        ...prev,
        sheets: prev.sheets.map((s) => (s.id === sheetId ? updated : s)),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  /* ==================== PAIEMENTS MAISHAPAY LIVE (MOBILE MONEY & CARTE PHASE 2) ==================== */
  const applySettledPayment = useCallback(
    (
      contribution: Contribution,
      wallet?: SheetWallet | null,
      ledgerEntry?: LedgerEntry | null
    ) => {
      setState((prev) => {
        const exists = prev.contributions.some((c) => c.id === contribution.id);
        const nextContributions = exists
          ? prev.contributions.map((c) =>
              c.id === contribution.id ? contribution : c
            )
          : [contribution, ...prev.contributions];

        const nextWallets =
          wallet && wallet.sheetId
            ? { ...prev.wallets, [wallet.sheetId]: wallet }
            : prev.wallets;

        const nextLedger =
          ledgerEntry && !prev.ledger.some((l) => l.id === ledgerEntry.id)
            ? [ledgerEntry, ...prev.ledger]
            : prev.ledger;

        return {
          ...prev,
          contributions: nextContributions,
          wallets: nextWallets,
          ledger: nextLedger,
        };
      });
    },
    []
  );

  const initiatePayment = useCallback(
    async (
      input: InitiatePaymentInput
    ): Promise<
      ActionResult<{
        contribution: Contribution;
        gatewayStatus: 'pending' | 'completed' | 'failed';
        message?: string;
      }>
    > => {
      const sheet = state.sheets.find((s) => s.id === input.sheetId);
      if (!sheet) return { ok: false, error: 'Fiche introuvable.' };
      if (sheet.status !== 'active') {
        return {
          ok: false,
          error: 'Cette fiche n’accepte pas les paiements actuellement.',
        };
      }
      if (isExpired(sheet.expiresAt)) {
        return { ok: false, error: 'Cette fiche de cotisation a expiré.' };
      }

      const finalAmount =
        sheet.visibility === 'private' &&
        sheet.amountType === 'fixed' &&
        sheet.fixedAmount
          ? sheet.fixedAmount
          : input.amount;

      if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
        return { ok: false, error: 'Montant invalide.' };
      }

      const phone = input.phone.trim();
      const operator = input.operatorOverride ?? detectOperator(phone);
      if (!phone || !operator) {
        return {
          ok: false,
          error:
            'Numéro Mobile Money non reconnu. Utilisez un préfixe Vodacom (+243 81/82/83), Airtel (+243 97/99) ou Orange (+243 84/85/89).',
        };
      }

      const callbackUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}#/payment/callback`
          : undefined;

      const res = await initiateMobileMoneyPaymentInZenbase({
        sheetId: sheet.id,
        amount: finalAmount,
        phone,
        operator,
        contributorName: input.contributorName ?? currentUser?.name,
        customerEmail: input.customerEmail ?? currentUser?.email,
        isAnonymous: sheet.visibility === 'public' && Boolean(input.isAnonymous),
        callbackUrl,
      });

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’initier le paiement MaishaPay.',
        };
      }

      applySettledPayment(
        res.data.contribution,
        res.data.wallet,
        res.data.ledgerEntry
      );

      return {
        ok: true,
        data: {
          contribution: res.data.contribution,
          gatewayStatus: res.data.gatewayStatus,
          message: res.data.message,
        },
      };
    },
    [currentUser, state.sheets, applySettledPayment]
  );

  const initiateCardPayment = useCallback(
    async (
      input: InitiateCardPaymentInput
    ): Promise<
      ActionResult<{
        contribution: Contribution;
        checkoutUrl?: string | null;
        message?: string;
      }>
    > => {
      const sheet = state.sheets.find((s) => s.id === input.sheetId);
      if (!sheet) return { ok: false, error: 'Fiche introuvable.' };
      if (sheet.status !== 'active' || isExpired(sheet.expiresAt)) {
        return {
          ok: false,
          error: 'Cette fiche n’accepte plus les paiements.',
        };
      }

      const finalAmount =
        sheet.visibility === 'private' &&
        sheet.amountType === 'fixed' &&
        sheet.fixedAmount
          ? sheet.fixedAmount
          : input.amount;
      if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
        return { ok: false, error: 'Montant invalide.' };
      }

      const callbackUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}#/payment/callback`
          : undefined;

      const res = await initiateCardPaymentInZenbase({
        sheetId: sheet.id,
        amount: finalAmount,
        cardBrand: input.cardBrand,
        customerFirstname: input.customerFirstname.trim(),
        customerLastname: input.customerLastname.trim(),
        customerEmail: input.customerEmail.trim(),
        customerPhone: input.customerPhone?.trim(),
        customerAddress: input.customerAddress?.trim(),
        customerCity: input.customerCity?.trim(),
        isAnonymous: sheet.visibility === 'public' && Boolean(input.isAnonymous),
        callbackUrl,
      });

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error:
            res.error ?? 'Impossible d’initier le paiement par carte bancaire.',
        };
      }

      applySettledPayment(
        res.data.contribution,
        res.data.wallet,
        res.data.ledgerEntry
      );

      return {
        ok: true,
        data: {
          contribution: res.data.contribution,
          checkoutUrl: res.data.checkoutUrl,
          message: res.data.message,
        },
      };
    },
    [state.sheets, applySettledPayment]
  );

  const verifyPayment = useCallback(
    async (
      txRef: string
    ): Promise<
      ActionResult<{
        alreadyProcessed: boolean;
        outcome: 'pending' | 'completed' | 'failed';
        contribution: Contribution;
        message?: string;
      }>
    > => {
      const res = await verifyPaymentInZenbase(txRef);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de vérifier ce paiement.',
        };
      }

      applySettledPayment(
        res.data.contribution,
        res.data.wallet,
        res.data.ledgerEntry
      );

      return {
        ok: true,
        data: {
          alreadyProcessed: res.data.alreadyProcessed,
          outcome: res.data.outcome,
          contribution: res.data.contribution,
          message: res.data.message,
        },
      };
    },
    [applySettledPayment]
  );

  const processPaymentCallback = useCallback(
    async (params: {
      transactionRefId: string;
      status?: string;
      operatorRefId?: string;
      description?: string;
    }): Promise<
      ActionResult<{
        outcome: 'pending' | 'completed' | 'failed';
        contribution: Contribution;
        message?: string;
      }>
    > => {
      const res = await forwardPaymentCallbackInZenbase(params);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de valider le retour MaishaPay.',
        };
      }
      applySettledPayment(
        res.data.contribution,
        res.data.wallet,
        res.data.ledgerEntry
      );
      return {
        ok: true,
        data: {
          outcome: res.data.outcome,
          contribution: res.data.contribution,
          message: res.data.message,
        },
      };
    },
    [applySettledPayment]
  );

  /* ==================== DÉCAISSEMENTS (WORKFLOW 5 STATUTS PERSISTÉ ZENBASE) ==================== */
  const requestWithdrawal = useCallback(
    async (input: {
      groupId: string;
      sheetId?: string | null;
      amount: number;
      currency: Currency;
      destinationPhone: string;
      operatorOverride?: MobileOperator;
    }): Promise<ActionResult<WithdrawalRequest>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      if (!isGroupAdminOf(input.groupId)) {
        return {
          ok: false,
          error:
            'Seul l’administrateur de ce groupe peut demander un décaissement.',
        };
      }
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: 'Montant de retrait invalide.' };
      }
      const operator =
        input.operatorOverride ?? detectOperator(input.destinationPhone);
      if (!operator) {
        return {
          ok: false,
          error: 'Numéro Mobile Money de destination invalide.',
        };
      }

      if (input.sheetId) {
        const wallet = state.wallets[input.sheetId];
        const locked = state.withdrawals
          .filter(
            (w) =>
              w.sheetId === input.sheetId &&
              (w.status === 'pending' || w.status === 'processing')
          )
          .reduce((acc, w) => acc + w.amount, 0);
        const available = (wallet?.netBalance ?? 0) - locked;
        if (input.amount > available) {
          return {
            ok: false,
            error:
              'Le montant dépasse le solde net disponible sur cette fiche.',
          };
        }
      }

      const res = await requestWithdrawalInZenbase({
        groupId: input.groupId,
        sheetId: input.sheetId ?? null,
        amount: input.amount,
        currency: input.currency,
        destinationPhone: input.destinationPhone.trim(),
        operator,
      });

      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’enregistrer la demande de retrait.',
        };
      }

      const created = res.data.withdrawal;
      setState((prev) => ({
        ...prev,
        withdrawals: [
          created,
          ...prev.withdrawals.filter((w) => w.id !== created.id),
        ],
      }));
      return { ok: true, data: created };
    },
    [currentUser, isGroupAdminOf, state.wallets, state.withdrawals]
  );

  const cancelWithdrawal = useCallback(
    async (
      withdrawalId: string
    ): Promise<ActionResult<WithdrawalRequest>> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await cancelWithdrawalInZenbase(withdrawalId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible d’annuler cette demande de retrait.',
        };
      }
      const updated = res.data.withdrawal;
      setState((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? updated : w
        ),
      }));
      return { ok: true, data: updated };
    },
    [currentUser]
  );

  const startWithdrawalProcessing = useCallback(
    async (
      withdrawalId: string
    ): Promise<ActionResult<WithdrawalRequest>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      const res = await startWithdrawalProcessingInZenbase(withdrawalId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de démarrer le traitement.',
        };
      }
      const updated = res.data.withdrawal;
      setState((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? updated : w
        ),
      }));
      return { ok: true, data: updated };
    },
    [currentUser]
  );

  const completeWithdrawal = useCallback(
    async (
      withdrawalId: string
    ): Promise<ActionResult<WithdrawalRequest>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      const res = await executeB2CPayoutInZenbase(withdrawalId);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error:
            res.error ?? 'Impossible d’exécuter le transfert B2C MaishaPay.',
        };
      }
      const updated = res.data.withdrawal;
      const serverWallet = res.data.wallet;
      const serverLedger = res.data.ledgerEntry;

      setState((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? updated : w
        ),
        wallets:
          serverWallet && serverWallet.sheetId
            ? { ...prev.wallets, [serverWallet.sheetId]: serverWallet }
            : prev.wallets,
        ledger:
          serverLedger && !prev.ledger.some((l) => l.id === serverLedger.id)
            ? [serverLedger, ...prev.ledger]
            : prev.ledger,
      }));

      return { ok: true, data: updated };
    },
    [currentUser]
  );

  const rejectWithdrawal = useCallback(
    async (
      withdrawalId: string,
      rejectionReason: string
    ): Promise<ActionResult<WithdrawalRequest>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      if (!rejectionReason.trim()) {
        return { ok: false, error: 'Indiquez un motif de refus.' };
      }
      const res = await rejectWithdrawalInZenbase(
        withdrawalId,
        rejectionReason.trim()
      );
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de rejeter cette demande.',
        };
      }
      const updated = res.data.withdrawal;
      setState((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? updated : w
        ),
      }));
      return { ok: true, data: updated };
    },
    [currentUser]
  );

  /* ==================== NOTIFICATIONS ==================== */
  const markNotificationRead = useCallback(
    async (notificationId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      const res = await markNotificationReadInZenbase(notificationId);
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error ?? 'Erreur.' };
      }
      const updated = res.data.notification;
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? updated : n
        ),
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const markAllNotificationsRead = useCallback(async (): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Connexion requise.' };
    const res = await markAllNotificationsReadInZenbase();
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Erreur.' };
    }
    const readAt = res.data?.readAt ?? new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id && !n.readAt ? { ...n, readAt } : n
      ),
    }));
    return { ok: true };
  }, [currentUser]);

  /* ==================== UTILISATEURS & PARAMÈTRES (SUPER ADMIN) ==================== */
  const updateUserRole = useCallback(
    async (userId: string, role: UserRole): Promise<ActionResult> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      if (userId === currentUser.id && role !== 'super_admin') {
        return {
          ok: false,
          error:
            'Vous ne pouvez pas retirer votre propre rôle Super Administrateur.',
        };
      }

      const res = await adminUpdateUserRoleInZenbase(userId, role);
      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de modifier le rôle.',
        };
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? (res.data ?? { ...u, role }) : u
        ),
      }));

      if (res.queuedOffline) {
        const pending = await idbGetPendingMutations();
        setPendingSyncCount(pending.length);
      }

      return { ok: true, queuedOffline: res.queuedOffline };
    },
    [currentUser]
  );

  const toggleUserStatus = useCallback(
    async (userId: string): Promise<ActionResult> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      if (userId === currentUser.id) {
        return {
          ok: false,
          error: 'Vous ne pouvez pas suspendre votre propre compte.',
        };
      }

      const target = state.users.find((u) => u.id === userId);
      if (!target) {
        return { ok: false, error: 'Utilisateur introuvable.' };
      }
      const nextStatus = target.status === 'active' ? 'suspended' : 'active';

      const res = await adminSetUserStatusInZenbase(userId, nextStatus);
      if (!res.ok) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de modifier le statut du compte.',
        };
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? (res.data ?? { ...u, status: nextStatus }) : u
        ),
      }));

      if (res.queuedOffline) {
        const pending = await idbGetPendingMutations();
        setPendingSyncCount(pending.length);
      }

      return { ok: true, queuedOffline: res.queuedOffline };
    },
    [currentUser, state.users]
  );

  const adminResetUserPassword = useCallback(
    async (
      userId: string,
      options: { mode: 'direct' | 'email'; newPassword?: string }
    ): Promise<ActionResult<{ message: string }>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      return adminResetUserPasswordInZenbase(userId, options);
    },
    [currentUser]
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Connexion requise.' };
      return changeOwnPasswordInZenbase(currentPassword, newPassword);
    },
    [currentUser]
  );

  const adminUpdateUserEmail = useCallback(
    async (
      userId: string,
      email: string
    ): Promise<ActionResult<{ user: User; message?: string }>> => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      const res = await adminUpdateUserEmailInZenbase(userId, email);
      if (!res.ok || !res.data) {
        return {
          ok: false,
          error: res.error ?? 'Impossible de mettre à jour cet e-mail.',
        };
      }
      const updatedUser = res.data.user;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? updatedUser : u)),
      }));
      return { ok: true, data: res.data };
    },
    [currentUser]
  );

  const updateContactSettings = useCallback(
    (settings: ContactSettings): ActionResult => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      if (!settings.email.trim() || !settings.phone.trim()) {
        return {
          ok: false,
          error: 'L’e-mail et le numéro de téléphone de contact sont requis.',
        };
      }
      setState((prev) => ({
        ...prev,
        siteSettings: {
          ...prev.siteSettings,
          contact: {
            ...settings,
            headline: settings.headline.trim(),
            intro: settings.intro.trim(),
            email: settings.email.trim(),
            phone: settings.phone.trim(),
            whatsapp: settings.whatsapp.trim(),
            address: settings.address.trim(),
            hours: settings.hours.trim(),
            responseTime: settings.responseTime.trim(),
          },
        },
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const updateAboutSettings = useCallback(
    (settings: AboutSettings): ActionResult => {
      if (!currentUser || currentUser.role !== 'super_admin') {
        return {
          ok: false,
          error: 'Action réservée au Super Administrateur.',
        };
      }
      if (!settings.headline.trim() || !settings.mission.trim()) {
        return {
          ok: false,
          error: 'Le titre principal et la mission sont obligatoires.',
        };
      }
      setState((prev) => ({
        ...prev,
        siteSettings: {
          ...prev.siteSettings,
          about: {
            headline: settings.headline.trim(),
            subtitle: settings.subtitle.trim(),
            mission: settings.mission.trim(),
            values: settings.values
              .filter((v) => v.title.trim())
              .map((v) => ({
                ...v,
                title: v.title.trim(),
                description: v.description.trim(),
              })),
            stats: settings.stats
              .filter((s) => s.value.trim() && s.label.trim())
              .map((s) => ({
                ...s,
                value: s.value.trim(),
                label: s.label.trim(),
              })),
          },
        },
      }));
      return { ok: true };
    },
    [currentUser]
  );

  const submitContactMessage = useCallback(
    (input: {
      name: string;
      email: string;
      phone?: string;
      subject: string;
      message: string;
    }): ActionResult<ContactMessage> => {
      if (!input.name.trim() || !input.email.trim() || !input.message.trim()) {
        return {
          ok: false,
          error: 'Veuillez renseigner votre nom, e-mail et message.',
        };
      }
      const msg: ContactMessage = {
        id: `msg-${generateUuid().slice(0, 8)}`,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone?.trim() || undefined,
        subject: input.subject.trim() || 'Demande générale',
        message: input.message.trim(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        contactMessages: [msg, ...prev.contactMessages],
      }));
      return { ok: true, data: msg };
    },
    []
  );

  const value = useMemo(
    () => ({
      state,
      gatewayConfig,
      currentUser,
      isSuperAdmin,
      managedGroups,
      isGroupAdmin,
      isGroupAdminOf,
      unreadNotificationsCount,
      authReady,
      isDomainLoading,
      pendingSyncCount,
      pushSupported,
      pushPermission,
      pushEnabled,
      pushBusy,
      enablePush,
      disablePush,
      refreshUsers,
      refreshDomainData,
      logout,
      loginWithCredentials,
      registerMember,
      requestPasswordReset,
      resetPassword,
      changePassword,
      updateProfile,
      updateUserPreferences,
      uploadAvatar,
      createGroup,
      assignGroupAdmin,
      updateGroup,
      deleteGroup,
      ensureGroupInviteCode,
      joinGroupByInviteCode,
      inviteMemberToGroup,
      cancelInvitation,
      removeMemberFromGroup,
      respondToInvitation,
      leaveGroup,
      createSheet,
      publishDraftSheet,
      updateSheet,
      closeSheet,
      deleteSheet,
      moderatePublicSheet,
      initiatePayment,
      initiateCardPayment,
      verifyPayment,
      processPaymentCallback,
      requestWithdrawal,
      cancelWithdrawal,
      startWithdrawalProcessing,
      completeWithdrawal,
      rejectWithdrawal,
      markNotificationRead,
      markAllNotificationsRead,
      updateUserRole,
      toggleUserStatus,
      adminResetUserPassword,
      adminUpdateUserEmail,
      updateContactSettings,
      updateAboutSettings,
      submitContactMessage,
    }),
    [
      state,
      gatewayConfig,
      currentUser,
      isSuperAdmin,
      managedGroups,
      isGroupAdmin,
      isGroupAdminOf,
      unreadNotificationsCount,
      authReady,
      isDomainLoading,
      pendingSyncCount,
      pushSupported,
      pushPermission,
      pushEnabled,
      pushBusy,
      enablePush,
      disablePush,
      refreshUsers,
      refreshDomainData,
      logout,
      loginWithCredentials,
      registerMember,
      requestPasswordReset,
      resetPassword,
      changePassword,
      updateProfile,
      updateUserPreferences,
      uploadAvatar,
      createGroup,
      assignGroupAdmin,
      updateGroup,
      deleteGroup,
      ensureGroupInviteCode,
      joinGroupByInviteCode,
      inviteMemberToGroup,
      cancelInvitation,
      removeMemberFromGroup,
      respondToInvitation,
      leaveGroup,
      createSheet,
      publishDraftSheet,
      updateSheet,
      closeSheet,
      deleteSheet,
      moderatePublicSheet,
      initiatePayment,
      initiateCardPayment,
      verifyPayment,
      processPaymentCallback,
      requestWithdrawal,
      cancelWithdrawal,
      startWithdrawalProcessing,
      completeWithdrawal,
      rejectWithdrawal,
      markNotificationRead,
      markAllNotificationsRead,
      updateUserRole,
      toggleUserStatus,
      adminResetUserPassword,
      adminUpdateUserEmail,
      updateContactSettings,
      updateAboutSettings,
      submitContactMessage,
    ]
  );

  return (
    <RoundContext.Provider value={value}>{children}</RoundContext.Provider>
  );
};

export function useRound() {
  const ctx = useContext(RoundContext);
  if (!ctx) throw new Error('useRound must be used inside RoundProvider');
  return ctx;
}
