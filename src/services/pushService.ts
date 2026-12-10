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

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`Timeout (${ms}ms) : ${label}`));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function resolveServiceWorkerPath(): string {
  if (typeof window === 'undefined') return '/zenbase-sw.js';
  try {
    const url = new URL('./zenbase-sw.js', document.baseURI || window.location.href);
    return url.pathname;
  } catch {
    return '/zenbase-sw.js';
  }
}

export function isPushSupportedInBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  return 'Notification' in window;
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
 * auprès de Zenbase Push (Web Push VAPID avec repli automatique WS/SSE Store & Forward)
 * et synchronise les topics. Ne bloque jamais indéfiniment (timeout + try/catch).
 */
export async function enablePushNotifications(params: {
  activeGroupIds: string[];
  userId: string | null;
}): Promise<ServiceResult<{ token: string; topics: string[]; transport: string }>> {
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

  try {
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

    const swPath = resolveServiceWorkerPath();
    const deviceName = buildDeviceName();

    // 1. Tenter Web Push VAPID (RFC 8030) avec timeout de sécurité de 8 secondes
    let reg: Awaited<ReturnType<typeof zb.push.getToken>> | null = null;
    try {
      reg = await withTimeout(
        zb.push.getToken({
          transport: 'auto',
          serviceWorkerPath: swPath,
          deviceName,
          existingToken: reuseToken,
        }),
        8000,
        'Web Push registration'
      );
    } catch {
      reg = null;
    }

    // 2. Repli automatique souverain WebSocket/SSE + Store & Forward
    // (ex. navigateur Brave sans Google Push, Service Worker bloqué ou sous-chemin)
    if (!reg || reg.error || !reg.data?.token) {
      try {
        reg = await withTimeout(
          zb.push.getToken({
            transport: 'ws',
            deviceName,
            existingToken: reuseToken,
          }),
          8000,
          'Zenbase WS Push registration'
        );
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Délai dépassé lors de l’activation des notifications Push.',
        };
      }
    }

    if (!reg || reg.error || !reg.data?.token) {
      return {
        ok: false,
        error:
          reg?.error ||
          'Impossible d’enregistrer cet appareil pour les notifications Push.',
      };
    }

    const token = reg.data.token;
    const platform = String(reg.data.platform || 'web');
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
      await withTimeout(
        zb.push.subscribeToTopic(toSubscribe, token),
        6000,
        'subscribeToTopic'
      ).catch(() => undefined);
    }
    if (toUnsubscribe.length > 0) {
      await withTimeout(
        zb.push.unsubscribeFromTopic(toUnsubscribe, token),
        6000,
        'unsubscribeFromTopic'
      ).catch(() => undefined);
    }

    savePushState({
      enabled: true,
      token,
      topics: desiredTopics,
      boundUserId: params.userId,
    });

    return { ok: true, data: { token, topics: desiredTopics, transport: platform } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue lors de l’activation des notifications.',
    };
  }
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
  try {
    const token = getStoredPushToken() ?? zb.push.getCurrentToken();
    if (token && !isBrowserOffline()) {
      await withTimeout(
        zb.push.unregister(token),
        5000,
        'unregister push'
      ).catch(() => undefined);
    }
  } finally {
    zb.push.setCurrentToken(null);
    savePushState({
      enabled: false,
      token: null,
      topics: [],
      boundUserId: null,
    });
  }
  return { ok: true };
}

function normalizeHashRoute(raw?: string | null): string {
  let clean = String(raw || '').trim();
  if (!clean || clean === './' || clean === '/') return '/public';
  if (clean.startsWith('#')) clean = clean.slice(1);
  if (clean.startsWith('./')) clean = clean.slice(1);
  if (!clean.startsWith('/')) clean = `/${clean}`;
  return clean;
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

  let swNavHandler: ((ev: MessageEvent) => void) | null = null;
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    swNavHandler = (ev: MessageEvent) => {
      if (ev.data?.type === 'ZENBASE_PUSH_NAVIGATE' && ev.data?.path) {
        const nextHash = `#${normalizeHashRoute(ev.data.path)}`;
        if (window.location.hash !== nextHash) {
          window.location.hash = nextHash;
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', swNavHandler);
  }

  try {
    const unsub = await zb.push.onMessage(
      (message) => {
        onPush(message);
        // Afficher une notification système si livré via WS/SSE (avec clic compatible HashRouter)
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted' &&
          message.notification?.title
        ) {
          try {
            const clickTarget = normalizeHashRoute(
              message.notification.click_action ||
                (typeof message.data?.click_action === 'string'
                  ? message.data.click_action
                  : '/public')
            );
            const n = new Notification(message.notification.title, {
              body: message.notification.body || '',
              icon: message.notification.icon || './pwa-192x192.png',
              tag: message.id || undefined,
            });
            n.onclick = () => {
              window.focus();
              window.location.hash = `#${clickTarget}`;
              n.close();
            };
          } catch {
            // Certains navigateurs mobiles imposent ServiceWorkerRegistration.showNotification
          }
        }
      },
      {
        token,
        autoAck: true,
        replayPending: true,
      }
    );

    return () => {
      unsub();
      if (swNavHandler && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', swNavHandler);
      }
    };
  } catch {
    if (swNavHandler && 'serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', swNavHandler);
    }
    return () => undefined;
  }
}
