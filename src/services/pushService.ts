import type { ZenbasePushMessage } from '@hacp0012/zenbase-sdk';
import { zb } from '../lib/zenbase';
import type { ServiceResult } from './userAuthService';

export const PUBLIC_CAGNOTTES_TOPIC = 'public_cagnottes';

const STORAGE_TOKEN_KEY = 'round_push_token_v1';
const STORAGE_ENABLED_KEY = 'round_push_enabled_v1';
const STORAGE_TOPICS_KEY = 'round_push_topics_v1';
const STORAGE_BOUND_USER_KEY = 'round_push_bound_user_v1';

export type BrowserPushPermission = 'default' | 'granted' | 'denied' | 'unsupported';

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function isPushSupportedInBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  return 'Notification' in window && 'serviceWorker' in navigator;
}

export function getBrowserPushPermission(): BrowserPushPermission {
  if (!isPushSupportedInBrowser()) return 'unsupported';
  return Notification.permission as BrowserPushPermission;
}

export function getStoredPushEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(STORAGE_ENABLED_KEY) === 'true';
}

export function getStoredPushToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = window.localStorage.getItem(STORAGE_TOKEN_KEY);
  return token && token.trim() ? token.trim() : null;
}

function getStoredTopics(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_TOPICS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function savePushState(params: {
  enabled: boolean;
  token: string | null;
  topics: string[];
  boundUserId: string | null;
}) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_ENABLED_KEY,
    params.enabled ? 'true' : 'false'
  );
  if (params.token) {
    window.localStorage.setItem(STORAGE_TOKEN_KEY, params.token);
  } else {
    window.localStorage.removeItem(STORAGE_TOKEN_KEY);
  }
  window.localStorage.setItem(
    STORAGE_TOPICS_KEY,
    JSON.stringify(params.topics)
  );
  if (params.boundUserId) {
    window.localStorage.setItem(STORAGE_BOUND_USER_KEY, params.boundUserId);
  } else {
    window.localStorage.removeItem(STORAGE_BOUND_USER_KEY);
  }
}

function buildDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Round Web';
  const ua = navigator.userAgent;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Firefox\//i.test(ua)
        ? 'Firefox'
        : /Safari\//i.test(ua)
          ? 'Safari'
          : 'Web';
  return `Round ${browser} (${isMobile ? 'Mobile' : 'Desktop'})`;
}

export function computeDesiredTopics(
  activeGroupIds: string[],
  isAuthenticated: boolean
): string[] {
  const set = new Set<string>([PUBLIC_CAGNOTTES_TOPIC]);
  if (isAuthenticated) {
    for (const gid of activeGroupIds) {
      if (gid && gid.trim()) {
        set.add(`group_${gid.trim()}`);
      }
    }
  }
  return Array.from(set).sort();
}

/**
 * Demande la permission navigateur (si nécessaire), enregistre l'appareil
 * auprès de Zenbase Push (Web Push VAPID + Store & Forward) et synchronise les topics.
 * Fonctionne aussi bien pour un visiteur non connecté (public_cagnottes) que pour un membre connecté.
 */
export async function enablePushNotifications(params: {
  activeGroupIds: string[];
  userId: string | null;
}): Promise<ServiceResult<{ token: string; topics: string[] }>> {
  if (!isPushSupportedInBrowser()) {
    return {
      ok: false,
      error: 'Votre navigateur ne prend pas en charge les notifications Push.',
    };
  }
  if (isBrowserOffline()) {
    return {
      ok: false,
      error: 'Connexion Internet requise pour activer les notifications Push.',
    };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      error:
        'Permission refusée. Autorisez les notifications pour Round dans les réglages de votre navigateur.',
    };
  }

  const existingToken = getStoredPushToken();
  const prevBoundUser =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(STORAGE_BOUND_USER_KEY)
      : null;

  // Si un appareil était lié à un autre utilisateur et qu'on passe visiteur anonyme, on crée un token neuf
  const reuseToken =
    existingToken && (!prevBoundUser || prevBoundUser === params.userId)
      ? existingToken
      : undefined;

  if (existingToken && !reuseToken) {
    await zb.push.unregister(existingToken).catch(() => undefined);
  }

  const reg = await zb.push.getToken({
    transport: 'auto',
    serviceWorkerPath: '/zenbase-sw.js',
    deviceName: buildDeviceName(),
    existingToken: reuseToken,
  });

  if (reg.error || !reg.data?.token) {
    return {
      ok: false,
      error:
        reg.error ||
        'Impossible d’enregistrer cet appareil pour les notifications Push.',
    };
  }

  const token = reg.data.token;
  zb.push.setCurrentToken(token);

  const desiredTopics = computeDesiredTopics(
    params.activeGroupIds,
    Boolean(params.userId)
  );
  const currentServerTopics = Array.isArray(reg.data.topics)
    ? reg.data.topics
    : getStoredTopics();

  const toSubscribe = desiredTopics.filter(
    (t) => !currentServerTopics.includes(t)
  );
  const toUnsubscribe = currentServerTopics.filter(
    (t) => !desiredTopics.includes(t)
  );

  if (toSubscribe.length > 0) {
    await zb.push.subscribeToTopic(toSubscribe, token).catch(() => undefined);
  }
  if (toUnsubscribe.length > 0) {
    await zb.push
      .unsubscribeFromTopic(toUnsubscribe, token)
      .catch(() => undefined);
  }

  savePushState({
    enabled: true,
    token,
    topics: desiredTopics,
    boundUserId: params.userId,
  });

  return { ok: true, data: { token, topics: desiredTopics } };
}

/**
 * Synchronise silencieusement l'appareil déjà activé lors d'un login, logout ou changement de groupes.
 * Ne déclenche JAMAIS de popup navigateur si l'utilisateur n'a pas déjà accordé la permission.
 */
export async function syncPushSubscription(params: {
  activeGroupIds: string[];
  userId: string | null;
}): Promise<string | null> {
  if (!isPushSupportedInBrowser() || isBrowserOffline()) return null;
  if (!getStoredPushEnabled() || Notification.permission !== 'granted') {
    return null;
  }

  const res = await enablePushNotifications(params);
  return res.ok && res.data ? res.data.token : null;
}

/**
 * Désactive les notifications Push sur cet appareil et supprime le token côté serveur.
 */
export async function disablePushNotifications(): Promise<ServiceResult> {
  const token = getStoredPushToken() ?? zb.push.getCurrentToken();
  if (token && !isBrowserOffline()) {
    await zb.push.unregister(token).catch(() => undefined);
  }
  zb.push.setCurrentToken(null);
  savePushState({
    enabled: false,
    token: null,
    topics: [],
    boundUserId: null,
  });
  return { ok: true };
}

/**
 * Démarre l'écoute live WebSocket/SSE + rejeu Store & Forward quand l'onglet est ouvert.
 */
export async function startPushMessageListener(
  token: string,
  onPush: (message: ZenbasePushMessage) => void
): Promise<() => void> {
  if (!token || isBrowserOffline()) {
    return () => undefined;
  }
  zb.push.setCurrentToken(token);
  try {
    return await zb.push.onMessage(onPush, {
      token,
      autoAck: true,
      replayPending: true,
    });
  } catch {
    return () => undefined;
  }
}
