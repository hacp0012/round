import type { ZenbaseDocument } from '@hacp0012/zenbase-sdk';
import { normalizePhoneForMatch } from '../components/PhoneInput';
import {
  idbClearSession,
  idbEnqueueMutation,
  idbGetPendingMutations,
  idbGetSession,
  idbRemoveMutation,
  idbSaveSession,
  type OfflineMutation,
} from '../lib/indexedDb';
import {
  zb,
  type AdminManageUserProfilePayload,
  type AdminManageUserResponse,
  type CheckAvailabilityResponse,
  type ResolveIdentifierResponse,
  type ZenbaseProfileDocument,
} from '../lib/zenbase';
import type { User, UserRole, UserStatus } from '../types/round';
import { generateUuid } from '../utils/format';

export interface ServiceResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
  queuedOffline?: boolean;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function isNetworkFailure(error: string | null | undefined): boolean {
  if (!error) return false;
  const lower = error.toLowerCase();
  return (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('abort') ||
    lower.includes('offline')
  );
}

function normalizeRole(value: unknown): UserRole {
  if (value === 'super_admin' || value === 'admin') {
    return 'super_admin';
  }
  return 'member';
}

function normalizeStatus(value: unknown): UserStatus {
  return value === 'suspended' ? 'suspended' : 'active';
}

function resolveAvatarUrl(
  rawUrl?: string,
  avatarFileId?: string
): string | undefined {
  if (avatarFileId) {
    return zb.storage.getImageUrl(avatarFileId, {
      width: 320,
      height: 320,
      fit: 'cover',
      quality: 82,
      format: 'auto',
    });
  }
  if (!rawUrl || rawUrl.startsWith('/src/assets/')) {
    return undefined;
  }
  return rawUrl;
}

export function mapProfileDocToUser(
  doc: ZenbaseDocument<ZenbaseProfileDocument>
): User {
  const raw = (doc.data ?? doc) as Partial<ZenbaseProfileDocument>;
  const avatarFileId = raw.avatar_file_id || undefined;
  return {
    id: String(raw.user_id ?? doc.id),
    name: String(raw.name ?? 'Membre Round'),
    email: String(raw.email ?? raw.auth_email ?? ''),
    phone: String(raw.phone ?? ''),
    address: raw.address || 'Kinshasa, RDC',
    avatarUrl: resolveAvatarUrl(raw.avatar_url, avatarFileId),
    avatarFileId,
    notifInvites: raw.notif_invites ?? true,
    hideAmounts: raw.hide_amounts ?? false,
    role: normalizeRole(raw.role),
    status: normalizeStatus(raw.status),
    createdAt: doc.created_at ?? new Date().toISOString(),
  };
}

export function mapAdminPayloadToUser(
  payload: AdminManageUserProfilePayload
): User {
  const avatarFileId = payload.avatar_file_id || undefined;
  return {
    id: String(payload.user_id),
    name: String(payload.name ?? 'Membre Round'),
    email: String(payload.email ?? payload.auth_email ?? ''),
    phone: String(payload.phone ?? ''),
    address: payload.address || 'Kinshasa, RDC',
    avatarUrl: resolveAvatarUrl(payload.avatar_url, avatarFileId),
    avatarFileId,
    notifInvites: payload.notif_invites ?? true,
    hideAmounts: payload.hide_amounts ?? false,
    role: normalizeRole(payload.role),
    status: normalizeStatus(payload.status),
    createdAt: payload.created_at ?? new Date().toISOString(),
  };
}

function translateAuthError(rawError: string | null | undefined): string {
  if (!rawError) return 'Une erreur est survenue. Veuillez réessayer.';
  const lower = rawError.toLowerCase();
  if (
    lower.includes('invalid credentials') ||
    lower.includes('incorrect') ||
    lower.includes('401') ||
    lower.includes('unauthorized')
  ) {
    return 'Identifiants ou mot de passe incorrects.';
  }
  if (lower.includes('blocked') || lower.includes('suspend')) {
    return 'Ce compte est temporairement suspendu. Contactez l’équipe support.';
  }
  if (lower.includes('already') || lower.includes('taken') || lower.includes('exists') || lower.includes('409')) {
    return 'Un compte existe déjà avec cet e-mail ou ce numéro.';
  }
  if (lower.includes('password') && lower.includes('6')) {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (lower.includes('cors') || lower.includes('403')) {
    return 'Accès refusé par le serveur Zenbase (vérifiez vos permissions ou la configuration CORS).';
  }
  if (isNetworkFailure(rawError)) {
    return 'Connexion réseau indisponible. Vérifiez votre accès Internet.';
  }
  return rawError;
}

async function findProfileRecordByUserId(
  userId: string
): Promise<ZenbaseDocument<ZenbaseProfileDocument> | null> {
  const byId = await zb.collection<ZenbaseProfileDocument>('profiles').find(userId);
  if (!byId.error && byId.data) {
    return byId.data;
  }
  const byField = await zb
    .collection<ZenbaseProfileDocument>('profiles')
    .where('user_id', '==', userId)
    .first();
  if (!byField.error && byField.data) {
    return byField.data;
  }
  return null;
}

async function ensureProfileForAuthUser(params: {
  userId: string;
  authEmail: string;
  name?: string;
  displayEmail?: string;
  phone?: string;
  address?: string;
}): Promise<ServiceResult<User>> {
  const existing = await findProfileRecordByUserId(params.userId);
  if (existing) {
    return { ok: true, data: mapProfileDocToUser(existing) };
  }

  const cleanPhone = (params.phone ?? '').trim() || '+243 81 000 0000';
  const normPhone = normalizePhoneForMatch(cleanPhone) || '243810000000';
  const fallbackName =
    params.name?.trim() ||
    params.authEmail.split('@')[0]?.replace(/[._-]+/g, ' ') ||
    'Membre Round';

  const doc: ZenbaseProfileDocument = {
    user_id: params.userId,
    auth_email: params.authEmail.toLowerCase(),
    name: fallbackName,
    email: (params.displayEmail || params.authEmail).toLowerCase(),
    phone: cleanPhone,
    phone_normalized: normPhone,
    address: params.address?.trim() || 'Kinshasa, RDC',
    avatar_url: '',
    avatar_file_id: '',
    notif_invites: true,
    hide_amounts: false,
    role: 'member',
    status: 'active',
  };

  const created = await zb
    .collection<ZenbaseProfileDocument>('profiles')
    .upsert(params.userId, doc);

  if (created.error || !created.data) {
    return {
      ok: false,
      error: translateAuthError(created.error ?? 'Impossible de créer le profil utilisateur.'),
    };
  }

  return { ok: true, data: mapProfileDocToUser(created.data) };
}

export async function fetchAllProfiles(): Promise<ServiceResult<User[]>> {
  if (!zb.auth.isAuthenticated()) {
    return { ok: false, error: 'Non authentifié.' };
  }
  if (isBrowserOffline()) {
    return { ok: false, error: 'Mode hors-ligne actif.' };
  }
  const { data, error } = await zb
    .collection<ZenbaseProfileDocument>('profiles')
    .orderBy('created_at', 'desc')
    .limit(500)
    .get();

  if (error) {
    return { ok: false, error: translateAuthError(error) };
  }

  const mapped = (data ?? []).map(mapProfileDocToUser);
  return { ok: true, data: mapped };
}

export async function restoreZenbaseSession(): Promise<{
  user: User | null;
  profiles: User[] | null;
  offline: boolean;
}> {
  const stored = await idbGetSession();
  if (!stored || !stored.token) {
    return { user: null, profiles: null, offline: isBrowserOffline() };
  }

  zb.auth.setToken(stored.token);

  if (isBrowserOffline()) {
    return { user: stored.user, profiles: null, offline: true };
  }

  const userRes = await zb.auth.getUser();
  if (userRes.error || !userRes.data?.user) {
    if (isNetworkFailure(userRes.error)) {
      return { user: stored.user, profiles: null, offline: true };
    }
    zb.auth.clearSession();
    await idbClearSession();
    return { user: null, profiles: null, offline: false };
  }

  const authUser = userRes.data.user;
  if (authUser.is_blocked) {
    await zb.auth.signOut().catch(() => undefined);
    await idbClearSession();
    return { user: null, profiles: null, offline: false };
  }

  const profileRes = await ensureProfileForAuthUser({
    userId: authUser.id,
    authEmail: authUser.email,
    name: stored.user.name,
    displayEmail: stored.user.email,
    phone: stored.user.phone,
    address: stored.user.address,
  });

  if (!profileRes.ok || !profileRes.data) {
    return { user: stored.user, profiles: null, offline: false };
  }

  if (profileRes.data.status === 'suspended') {
    await zb.auth.signOut().catch(() => undefined);
    await idbClearSession();
    return { user: null, profiles: null, offline: false };
  }

  await idbSaveSession({
    token: stored.token,
    userId: profileRes.data.id,
    user: profileRes.data,
    updatedAt: new Date().toISOString(),
  });

  const allProfilesRes = await fetchAllProfiles();

  return {
    user: profileRes.data,
    profiles: allProfilesRes.ok ? (allProfilesRes.data ?? null) : null,
    offline: false,
  };
}

export async function signInWithZenbase(input: {
  method: 'phone' | 'email';
  identifier: string;
  password: string;
}): Promise<ServiceResult<{ user: User }>> {
  const identifier = input.identifier.trim();
  const password = input.password;

  if (!identifier) {
    return {
      ok: false,
      error:
        input.method === 'phone'
          ? 'Veuillez saisir votre numéro de téléphone.'
          : 'Veuillez saisir votre adresse e-mail.',
    };
  }
  if (!password || password.length < 4) {
    return {
      ok: false,
      error: 'Veuillez saisir votre mot de passe.',
    };
  }
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour vous authentifier sur Round.',
    };
  }

  let authEmail = '';

  // Optimisation performance : en mode e-mail, authentification directe sans
  // aller-retour supplémentaire vers la Web Function auth-resolve-identifier.
  if (input.method === 'email') {
    authEmail = identifier.toLowerCase();
  } else {
    const resolveRes = await zb.functions.invoke<ResolveIdentifierResponse>(
      'auth-resolve-identifier',
      {
        action: 'resolve',
        method: 'phone',
        identifier,
      }
    );

    if (resolveRes.error || !resolveRes.data) {
      return {
        ok: false,
        error: translateAuthError(resolveRes.error),
      };
    }
    if (!resolveRes.data.found) {
      return {
        ok: false,
        error: 'Aucun compte trouvé avec ce numéro de téléphone.',
      };
    }
    if (resolveRes.data.status === 'suspended') {
      return {
        ok: false,
        error:
          'Ce compte est temporairement suspendu. Contactez l’équipe support.',
      };
    }
    authEmail = String(resolveRes.data.auth_email ?? '').toLowerCase();
  }

  if (!authEmail) {
    return {
      ok: false,
      error: 'Impossible de résoudre cet identifiant de compte.',
    };
  }

  let session = await zb.auth.signInWithPassword(authEmail, password);

  // Fallback si l'utilisateur se connecte avec un e-mail défini/modifié par l'admin
  // différent de son auth_email d'origine (ex. compte créé par téléphone).
  if ((session.error || !session.user || !session.token) && input.method === 'email') {
    const resolveRes = await zb.functions.invoke<ResolveIdentifierResponse>(
      'auth-resolve-identifier',
      {
        action: 'resolve',
        method: 'email',
        identifier,
      }
    );
    const resolvedAuthEmail = String(resolveRes.data?.auth_email ?? '').toLowerCase();
    if (
      resolveRes.data?.found &&
      resolvedAuthEmail &&
      resolvedAuthEmail !== authEmail
    ) {
      if (resolveRes.data.status === 'suspended') {
        return {
          ok: false,
          error:
            'Ce compte est temporairement suspendu. Contactez l’équipe support.',
        };
      }
      authEmail = resolvedAuthEmail;
      session = await zb.auth.signInWithPassword(authEmail, password);
    }
  }

  if (session.error || !session.user || !session.token) {
    return {
      ok: false,
      error: translateAuthError(session.error),
    };
  }

  if (session.user.is_blocked) {
    await zb.auth.signOut().catch(() => undefined);
    return {
      ok: false,
      error:
        'Ce compte est temporairement suspendu. Contactez l’équipe support.',
    };
  }

  const profileRes = await ensureProfileForAuthUser({
    userId: session.user.id,
    authEmail: session.user.email,
  });

  if (!profileRes.ok || !profileRes.data) {
    await zb.auth.signOut().catch(() => undefined);
    return {
      ok: false,
      error: profileRes.error ?? 'Impossible de charger votre profil.',
    };
  }

  if (profileRes.data.status === 'suspended') {
    await zb.auth.signOut().catch(() => undefined);
    await idbClearSession();
    return {
      ok: false,
      error:
        'Ce compte est temporairement suspendu. Contactez l’équipe support.',
    };
  }

  await idbSaveSession({
    token: session.token,
    userId: profileRes.data.id,
    user: profileRes.data,
    updatedAt: new Date().toISOString(),
  });

  return {
    ok: true,
    data: {
      user: profileRes.data,
    },
  };
}

export async function registerWithZenbase(input: {
  name: string;
  email?: string;
  phone?: string;
  password?: string;
  address?: string;
}): Promise<ServiceResult<{ user: User; profiles: User[] }>> {
  const name = input.name.trim();
  const rawEmail = (input.email ?? '').trim().toLowerCase();
  const rawPhone = (input.phone ?? '').trim();
  const normPhone = rawPhone ? normalizePhoneForMatch(rawPhone) : '';
  const password = input.password?.trim() || '';

  if (!name) {
    return { ok: false, error: 'Veuillez renseigner votre nom complet.' };
  }
  if (!rawEmail && normPhone.length < 8) {
    return {
      ok: false,
      error: 'Veuillez renseigner un numéro de téléphone ou un e-mail valide.',
    };
  }
  if (password.length < 6) {
    return {
      ok: false,
      error: 'Le mot de passe doit contenir au moins 6 caractères.',
    };
  }
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour créer un compte Round.',
    };
  }

  const availRes = await zb.functions.invoke<CheckAvailabilityResponse>(
    'auth-resolve-identifier',
    {
      action: 'check_availability',
      email: rawEmail,
      phone: rawPhone,
    }
  );

  if (!availRes.error && availRes.data) {
    if (availRes.data.email_taken) {
      return {
        ok: false,
        error: 'Cet e-mail est déjà enregistré sur Round.',
      };
    }
    if (availRes.data.phone_taken) {
      return {
        ok: false,
        error: 'Ce numéro de téléphone est déjà associé à un compte Round.',
      };
    }
  }

  const authEmail = rawEmail || `u${normPhone}@phone.round.app`;
  const displayEmail = rawEmail || authEmail;
  const phone = rawPhone || '+243 81 000 0000';
  const normalizedForDb = normPhone || '243810000000';

  const signUpRes = await zb.auth.signUp(authEmail, password);
  if (signUpRes.error || !signUpRes.user || !signUpRes.token) {
    return {
      ok: false,
      error: translateAuthError(signUpRes.error),
    };
  }

  const profileDoc: ZenbaseProfileDocument = {
    user_id: signUpRes.user.id,
    auth_email: authEmail,
    name,
    email: displayEmail,
    phone,
    phone_normalized: normalizedForDb,
    address: input.address?.trim() || 'Kinshasa, RDC',
    avatar_url: '',
    avatar_file_id: '',
    notif_invites: true,
    hide_amounts: false,
    role: 'member',
    status: 'active',
  };

  const createdProfile = await zb
    .collection<ZenbaseProfileDocument>('profiles')
    .upsert(signUpRes.user.id, profileDoc);

  if (createdProfile.error || !createdProfile.data) {
    return {
      ok: false,
      error: translateAuthError(
        createdProfile.error ?? 'Compte créé mais impossible d’initialiser le profil.'
      ),
    };
  }

  const user = mapProfileDocToUser(createdProfile.data);

  await idbSaveSession({
    token: signUpRes.token,
    userId: user.id,
    user,
    updatedAt: new Date().toISOString(),
  });

  const profilesRes = await fetchAllProfiles();
  const profiles = profilesRes.ok && profilesRes.data ? profilesRes.data : [user];

  return {
    ok: true,
    data: {
      user,
      profiles,
    },
  };
}

export async function signOutFromZenbase(): Promise<void> {
  if (!isBrowserOffline() && zb.auth.isAuthenticated()) {
    await zb.auth.signOut().catch(() => undefined);
  } else {
    zb.auth.clearSession();
  }
  await idbClearSession();
}

export async function requestZenbasePasswordReset(input: {
  method: 'phone' | 'email';
  identifier: string;
}): Promise<ServiceResult<{ authEmail: string; maskedTarget: string }>> {
  const identifier = input.identifier.trim();
  if (!identifier) {
    return { ok: false, error: 'Veuillez renseigner votre identifiant.' };
  }
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour réinitialiser le mot de passe.',
    };
  }

  if (input.method === 'email') {
    const resetRes = await zb.functions.invoke<{
      found?: boolean;
      sent?: boolean;
      auth_email?: string;
      masked_target?: string;
      message?: string;
    }>('auth-resolve-identifier', {
      action: 'send_reset_email',
      email: identifier.toLowerCase(),
    });

    if (resetRes.error) {
      return {
        ok: false,
        error: resetRes.data?.message || translateAuthError(resetRes.error),
      };
    }
    if (resetRes.data && resetRes.data.found === false) {
      return {
        ok: false,
        error: 'Aucun compte Round n’est associé à cette adresse e-mail.',
      };
    }
    if (resetRes.data?.sent && resetRes.data.auth_email) {
      return {
        ok: true,
        data: {
          authEmail: String(resetRes.data.auth_email).toLowerCase(),
          maskedTarget: resetRes.data.masked_target || identifier,
        },
      };
    }
  }

  const resolveRes = await zb.functions.invoke<ResolveIdentifierResponse>(
    'auth-resolve-identifier',
    {
      action: 'resolve',
      method: input.method,
      identifier,
    }
  );

  let authEmail = '';
  let maskedTarget = identifier;

  if (!resolveRes.error && resolveRes.data) {
    if (!resolveRes.data.found) {
      return {
        ok: false,
        error:
          input.method === 'phone'
            ? 'Aucun compte Round n’est associé à ce numéro.'
            : 'Aucun compte Round n’est associé à cette adresse e-mail.',
      };
    }
    authEmail = String(resolveRes.data.auth_email ?? '').toLowerCase();
    maskedTarget = resolveRes.data.masked_target || identifier;
  } else if (input.method === 'email') {
    authEmail = identifier.toLowerCase();
  } else {
    return { ok: false, error: translateAuthError(resolveRes.error) };
  }

  if (authEmail.endsWith('@phone.round.app')) {
    return {
      ok: false,
      error:
        'Ce compte a été créé sans adresse e-mail. Ajoutez une adresse e-mail ou contactez un Administrateur pour la récupération.',
    };
  }

  const forgotRes = await zb.auth.forgotPassword(authEmail);
  if (forgotRes.error) {
    return { ok: false, error: translateAuthError(forgotRes.error) };
  }

  return {
    ok: true,
    data: {
      authEmail,
      maskedTarget,
    },
  };
}

export async function confirmZenbasePasswordReset(input: {
  authEmail: string;
  code: string;
  newPassword: string;
}): Promise<ServiceResult> {
  if (!input.code.trim()) {
    return { ok: false, error: 'Veuillez saisir le code à 6 chiffres reçu par e-mail.' };
  }
  if (!input.newPassword || input.newPassword.length < 6) {
    return {
      ok: false,
      error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
    };
  }
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour finaliser la réinitialisation.',
    };
  }

  const res = await zb.auth.resetPassword({
    email: input.authEmail.toLowerCase(),
    code: input.code.trim(),
    newPassword: input.newPassword,
    signIn: false,
  });

  if (res.error || !res.reset) {
    return {
      ok: false,
      error: translateAuthError(res.error ?? 'Code de vérification invalide ou expiré.'),
    };
  }

  return { ok: true };
}

export async function updateOwnZenbaseProfile(
  userId: string,
  patch: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    notifInvites?: boolean;
    hideAmounts?: boolean;
  }
): Promise<ServiceResult<User>> {
  const payload: {
    name?: string;
    email?: string;
    phone?: string;
    phone_normalized?: string;
    address?: string;
    notif_invites?: boolean;
    hide_amounts?: boolean;
  } = {};

  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.email !== undefined) payload.email = patch.email.trim().toLowerCase();
  if (patch.phone !== undefined) {
    payload.phone = patch.phone.trim();
    payload.phone_normalized = normalizePhoneForMatch(patch.phone.trim());
  }
  if (patch.address !== undefined) {
    payload.address = patch.address.trim() || 'Kinshasa, RDC';
  }
  if (patch.notifInvites !== undefined) {
    payload.notif_invites = Boolean(patch.notifInvites);
  }
  if (patch.hideAmounts !== undefined) {
    payload.hide_amounts = Boolean(patch.hideAmounts);
  }

  if (isBrowserOffline() || !zb.auth.isAuthenticated()) {
    await idbEnqueueMutation({
      id: `mut-${generateUuid()}`,
      type: 'update_profile',
      userId,
      payload,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, queuedOffline: true };
  }

  const record = await findProfileRecordByUserId(userId);
  const recordId = record?.id ?? userId;

  const updated = await zb
    .collection<ZenbaseProfileDocument>('profiles')
    .update(recordId, payload);

  if (updated.error || !updated.data) {
    if (isNetworkFailure(updated.error)) {
      await idbEnqueueMutation({
        id: `mut-${generateUuid()}`,
        type: 'update_profile',
        userId,
        payload,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, queuedOffline: true };
    }
    return { ok: false, error: translateAuthError(updated.error) };
  }

  const mapped = mapProfileDocToUser(updated.data);
  const token = zb.auth.getToken();
  if (token) {
    await idbSaveSession({
      token,
      userId: mapped.id,
      user: mapped,
      updatedAt: new Date().toISOString(),
    });
  }

  return { ok: true, data: mapped };
}

/**
 * Envoie une photo de profil déjà recadrée et compressée côté client vers
 * Zenbase Storage avec optimisation serveur native du SDK (`optimize` + `getImageUrl`),
 * puis met à jour le profil utilisateur en base et dans IndexedDB.
 */
export async function uploadProfileAvatarToZenbase(
  userId: string,
  compressedFile: File,
  previousAvatarFileId?: string
): Promise<ServiceResult<User>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour téléverser votre photo de profil.',
    };
  }
  if (!zb.auth.isAuthenticated()) {
    return {
      ok: false,
      error: 'Votre session a expiré. Veuillez vous reconnecter.',
    };
  }

  const ext = compressedFile.type === 'image/webp' ? 'webp' : 'jpg';
  const filename = `avatar-${userId}-${Date.now()}.${ext}`;

  const uploadRes = await zb.storage.upload(`avatars/${filename}`, compressedFile, {
    folder: '/avatars',
    filename,
    mimeType: compressedFile.type,
    optimize: {
      width: 512,
      height: 512,
      fit: 'cover',
      quality: 82,
      format: 'webp',
    },
  });

  if (uploadRes.error || !uploadRes.data) {
    const rawErr = uploadRes.error ?? '';
    if (rawErr.includes('413') || rawErr.toLowerCase().includes('quota')) {
      return {
        ok: false,
        error: 'Quota de stockage dépassé. Impossible d’enregistrer la photo.',
      };
    }
    return {
      ok: false,
      error: translateAuthError(
        uploadRes.error ?? 'Échec de l’envoi de la photo de profil.'
      ),
    };
  }

  const storedFile = uploadRes.data;
  const optimizedAvatarUrl = zb.storage.getImageUrl(storedFile.id, {
    width: 320,
    height: 320,
    fit: 'cover',
    quality: 82,
    format: 'auto',
  });

  const record = await findProfileRecordByUserId(userId);
  const recordId = record?.id ?? userId;

  const updated = await zb
    .collection<ZenbaseProfileDocument>('profiles')
    .update(recordId, {
      avatar_url: optimizedAvatarUrl,
      avatar_file_id: storedFile.id,
    });

  if (updated.error || !updated.data) {
    return {
      ok: false,
      error: translateAuthError(
        updated.error ?? 'Photo envoyée mais impossible de mettre à jour le profil.'
      ),
    };
  }

  // Nettoyage non bloquant de l'ancienne photo dans Zenbase Storage
  if (previousAvatarFileId && previousAvatarFileId !== storedFile.id) {
    void zb.storage.delete(previousAvatarFileId).catch(() => undefined);
  }

  const mapped = mapProfileDocToUser(updated.data);
  const token = zb.auth.getToken();
  if (token) {
    await idbSaveSession({
      token,
      userId: mapped.id,
      user: mapped,
      updatedAt: new Date().toISOString(),
    });
  }

  return { ok: true, data: mapped };
}

export async function adminUpdateUserRoleInZenbase(
  targetUserId: string,
  role: UserRole
): Promise<ServiceResult<User>> {
  if (isBrowserOffline()) {
    await idbEnqueueMutation({
      id: `mut-${generateUuid()}`,
      type: 'admin_update_role',
      targetUserId,
      role,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, queuedOffline: true };
  }

  const res = await zb.functions.invoke<AdminManageUserResponse>(
    'admin-manage-user',
    {
      action: 'update_role',
      target_user_id: targetUserId,
      role,
    }
  );

  if (res.error || !res.data?.profile) {
    if (isNetworkFailure(res.error)) {
      await idbEnqueueMutation({
        id: `mut-${generateUuid()}`,
        type: 'admin_update_role',
        targetUserId,
        role,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, queuedOffline: true };
    }
    return {
      ok: false,
      error: res.data?.message || translateAuthError(res.error),
    };
  }

  return { ok: true, data: mapAdminPayloadToUser(res.data.profile) };
}

export async function adminSetUserStatusInZenbase(
  targetUserId: string,
  status: UserStatus
): Promise<ServiceResult<User>> {
  if (isBrowserOffline()) {
    await idbEnqueueMutation({
      id: `mut-${generateUuid()}`,
      type: 'admin_set_status',
      targetUserId,
      status,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, queuedOffline: true };
  }

  const res = await zb.functions.invoke<AdminManageUserResponse>(
    'admin-manage-user',
    {
      action: 'set_status',
      target_user_id: targetUserId,
      status,
    }
  );

  if (res.error || !res.data?.profile) {
    if (isNetworkFailure(res.error)) {
      await idbEnqueueMutation({
        id: `mut-${generateUuid()}`,
        type: 'admin_set_status',
        targetUserId,
        status,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, queuedOffline: true };
    }
    return {
      ok: false,
      error: res.data?.message || translateAuthError(res.error),
    };
  }

  return { ok: true, data: mapAdminPayloadToUser(res.data.profile) };
}

export async function adminResetUserPasswordInZenbase(
  targetUserId: string,
  options: { mode: 'direct' | 'email'; newPassword?: string }
): Promise<ServiceResult<{ message: string }>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour réinitialiser un mot de passe.',
    };
  }
  if (!zb.auth.isAuthenticated()) {
    return { ok: false, error: 'Authentification requise.' };
  }

  const res = await zb.functions.invoke<{
    mode?: string;
    reset?: boolean;
    sent?: boolean;
    message?: string;
  }>('admin-manage-user', {
    action: 'reset_password',
    target_user_id: targetUserId,
    mode: options.mode,
    new_password: options.newPassword ?? '',
  });

  if (res.error || !res.data || (options.mode === 'direct' && !res.data.reset)) {
    return {
      ok: false,
      error:
        res.data?.message ||
        translateAuthError(res.error ?? 'Réinitialisation impossible.'),
    };
  }

  return {
    ok: true,
    data: {
      message:
        res.data.message || 'Le mot de passe a été réinitialisé avec succès.',
    },
  };
}

export async function changeOwnPasswordInZenbase(
  currentPassword: string,
  newPassword: string
): Promise<ServiceResult> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour modifier votre mot de passe.',
    };
  }
  if (!zb.auth.isAuthenticated()) {
    return {
      ok: false,
      error: 'Votre session a expiré. Veuillez vous reconnecter.',
    };
  }
  const cur = currentPassword.trim();
  const next = newPassword.trim();
  if (!cur) {
    return { ok: false, error: 'Veuillez saisir votre mot de passe actuel.' };
  }
  if (next.length < 6) {
    return {
      ok: false,
      error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
    };
  }
  if (cur === next) {
    return {
      ok: false,
      error: 'Le nouveau mot de passe doit être différent de l’ancien.',
    };
  }

  const res = await zb.auth.updatePassword(cur, next);
  if (res.error || !res.data?.updated) {
    const raw = (res.error ?? '').toLowerCase();
    if (
      raw.includes('current') ||
      raw.includes('incorrect') ||
      raw.includes('invalid') ||
      raw.includes('401') ||
      raw.includes('422')
    ) {
      return {
        ok: false,
        error: 'Le mot de passe actuel saisi est incorrect.',
      };
    }
    return {
      ok: false,
      error: translateAuthError(
        res.error ?? 'Impossible de modifier votre mot de passe.'
      ),
    };
  }

  return { ok: true };
}

export async function adminUpdateUserEmailInZenbase(
  targetUserId: string,
  email: string
): Promise<ServiceResult<{ user: User; message?: string }>> {
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour modifier l’adresse e-mail.',
    };
  }
  if (!zb.auth.isAuthenticated()) {
    return { ok: false, error: 'Authentification requise.' };
  }
  const cleanEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!cleanEmail || !emailRegex.test(cleanEmail)) {
    return { ok: false, error: 'Veuillez saisir une adresse e-mail valide.' };
  }

  const res = await zb.functions.invoke<AdminManageUserResponse>(
    'admin-manage-user',
    {
      action: 'update_email',
      target_user_id: targetUserId,
      email: cleanEmail,
    }
  );

  if (res.error || !res.data?.profile) {
    return {
      ok: false,
      error:
        res.data?.message ||
        translateAuthError(res.error ?? 'Impossible de modifier cet e-mail.'),
    };
  }

  return {
    ok: true,
    data: {
      user: mapAdminPayloadToUser(res.data.profile),
      message: res.data.message,
    },
  };
}

export async function flushOfflineMutations(): Promise<{
  syncedCount: number;
  remainingCount: number;
}> {
  if (isBrowserOffline() || !zb.auth.isAuthenticated()) {
    const pending = await idbGetPendingMutations();
    return { syncedCount: 0, remainingCount: pending.length };
  }

  const pending = await idbGetPendingMutations();
  let syncedCount = 0;

  for (const mut of pending) {
    const ok = await executeQueuedMutation(mut);
    if (ok) {
      await idbRemoveMutation(mut.id);
      syncedCount += 1;
    }
  }

  const remaining = await idbGetPendingMutations();
  return { syncedCount, remainingCount: remaining.length };
}

async function executeQueuedMutation(mut: OfflineMutation): Promise<boolean> {
  if (mut.type === 'update_profile') {
    const record = await findProfileRecordByUserId(mut.userId);
    const res = await zb
      .collection<ZenbaseProfileDocument>('profiles')
      .update(record?.id ?? mut.userId, mut.payload);
    return !res.error;
  }
  if (mut.type === 'admin_update_role') {
    const res = await zb.functions.invoke<AdminManageUserResponse>(
      'admin-manage-user',
      {
        action: 'update_role',
        target_user_id: mut.targetUserId,
        role: mut.role,
      }
    );
    return !res.error && Boolean(res.data?.profile);
  }
  if (mut.type === 'admin_set_status') {
    const res = await zb.functions.invoke<AdminManageUserResponse>(
      'admin-manage-user',
      {
        action: 'set_status',
        target_user_id: mut.targetUserId,
        status: mut.status,
      }
    );
    return !res.error && Boolean(res.data?.profile);
  }
  return false;
}
