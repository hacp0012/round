import type { RoundState, User, UserRole, UserStatus } from '../types/round';

const DB_NAME = 'round_offline_db';
const DB_VERSION = 1;

const STORE_SESSION = 'session';
const STORE_STATE = 'state';
const STORE_SYNC_QUEUE = 'sync_queue';

const SESSION_KEY = 'active_session';
const STATE_KEY = 'round_state_v3';

export interface StoredAuthSession {
  token: string;
  userId: string;
  user: User;
  updatedAt: string;
}

export type OfflineMutation =
  | {
      id: string;
      type: 'update_profile';
      userId: string;
      payload: {
        name?: string;
        email?: string;
        phone?: string;
        phone_normalized?: string;
        address?: string;
        notif_invites?: boolean;
        hide_amounts?: boolean;
      };
      createdAt: string;
    }
  | {
      id: string;
      type: 'admin_update_role';
      targetUserId: string;
      role: UserRole;
      createdAt: string;
    }
  | {
      id: string;
      type: 'admin_set_status';
      targetUserId: string;
      status: UserStatus;
      createdAt: string;
    };

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('IndexedDB indisponible dans cet environnement.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SESSION)) {
        db.createObjectStore(STORE_SESSION);
      }
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
        db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Impossible d’ouvrir IndexedDB.'));
    };
  });

  return dbPromise;
}

function runRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Transaction IndexedDB annulée.'));
  });
}

/**
 * Supprime les champs sensibles (ex. mot de passe) avant persistance hors-ligne.
 */
function sanitizeStateForOffline(state: RoundState): RoundState {
  return {
    ...state,
    users: state.users.map(({ password: _ignored, ...safeUser }) => safeUser),
  };
}

export async function idbGetSession(): Promise<StoredAuthSession | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SESSION, 'readonly');
    const result = await runRequest<StoredAuthSession | undefined>(
      tx.objectStore(STORE_SESSION).get(SESSION_KEY)
    );
    return result ?? null;
  } catch {
    return null;
  }
}

export async function idbSaveSession(session: StoredAuthSession): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SESSION, 'readwrite');
    const { password: _ignored, ...safeUser } = session.user;
    tx.objectStore(STORE_SESSION).put(
      {
        ...session,
        user: safeUser,
      },
      SESSION_KEY
    );
    await waitForTransaction(tx);
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export async function idbClearSession(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SESSION, 'readwrite');
    tx.objectStore(STORE_SESSION).delete(SESSION_KEY);
    await waitForTransaction(tx);
  } catch {
    // Ignore
  }
}

export async function idbGetAppState(): Promise<RoundState | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_STATE, 'readonly');
    const result = await runRequest<RoundState | undefined>(
      tx.objectStore(STORE_STATE).get(STATE_KEY)
    );
    return result ?? null;
  } catch {
    return null;
  }
}

export async function idbSaveAppState(state: RoundState): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_STATE, 'readwrite');
    tx.objectStore(STORE_STATE).put(sanitizeStateForOffline(state), STATE_KEY);
    await waitForTransaction(tx);
  } catch {
    // Ignore quota errors
  }
}

export async function idbClearAppState(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_STATE, 'readwrite');
    tx.objectStore(STORE_STATE).delete(STATE_KEY);
    await waitForTransaction(tx);
  } catch {
    // Ignore
  }
}

export async function idbEnqueueMutation(mutation: OfflineMutation): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SYNC_QUEUE, 'readwrite');
    tx.objectStore(STORE_SYNC_QUEUE).put(mutation);
    await waitForTransaction(tx);
  } catch {
    // Ignore
  }
}

export async function idbGetPendingMutations(): Promise<OfflineMutation[]> {
  if (!isIndexedDbAvailable()) return [];
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SYNC_QUEUE, 'readonly');
    const items = await runRequest<OfflineMutation[]>(
      tx.objectStore(STORE_SYNC_QUEUE).getAll()
    );
    return (items ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function idbRemoveMutation(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SYNC_QUEUE, 'readwrite');
    tx.objectStore(STORE_SYNC_QUEUE).delete(id);
    await waitForTransaction(tx);
  } catch {
    // Ignore
  }
}

/**
 * Nettoie l'ancienne clé localStorage afin de ne plus conserver d'état utilisateur
 * ou de mots de passe en clair dans localStorage.
 */
export function purgeLegacyLocalStorage(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem('round_platform_state_v1');
    }
  } catch {
    // Ignore
  }
}
