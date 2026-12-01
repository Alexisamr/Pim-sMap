import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  DeviceProfile,
  MagasinResume,
  NouveauReleve,
  Releve,
} from '../types';
import {
  DEFAULT_PARFUMS,
  groupRelevesByStore,
} from '../utils/pricing';

/**
 * ============================================================================
 * COUCHE DE DONNÉES — Pim'sMap (Synchronisation temps réel Firebase Firestore)
 * ============================================================================
 * Tous les relevés de prix et nouveaux parfums sont enregistrés dans Firestore
 * et diffusés en temps réel (onSnapshot) à tous les utilisateurs connectés,
 * quel que soit leur téléphone. Un cache localStorage conserve les données
 * pour l'affichage hors ligne.
 * ============================================================================
 */

const RELEVES_COLLECTION = 'releves';
const PARFUMS_COLLECTION = 'parfums';
const DEVICES_COLLECTION = 'devices';

const STORAGE_KEY_RELEVES_CACHE = 'pimsmap_releves_cache_v1';
const STORAGE_KEY_PARFUMS_CACHE = 'pimsmap_parfums_cache_v1';
const STORAGE_KEY_DEVICES_CACHE = 'pimsmap_devices_cache_v1';
const STORAGE_KEY_CLIENT_ID = 'pimsmap_client_id_v1';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function generateId(prefix = 'rel'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || generateId('id');
}

/** Identifiant persistant de cet appareil (permet d'identifier ses propres découvertes) */
export function getDeviceClientId(): string {
  if (!isBrowser()) return 'server-client';
  const existing = window.localStorage.getItem(STORAGE_KEY_CLIENT_ID);
  if (existing && /^[a-zA-Z0-9_-]{1,128}$/.test(existing)) {
    return existing;
  }
  const created = sanitizeId(generateId('dev'));
  window.localStorage.setItem(STORAGE_KEY_CLIENT_ID, created);
  return created;
}

function readRelevesCache(): Releve[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RELEVES_CACHE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Releve[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  } catch {
    return [];
  }
}

function writeRelevesCache(releves: Releve[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY_RELEVES_CACHE,
      JSON.stringify(releves)
    );
  } catch {
    // Ignore les erreurs de quota localStorage
  }
}

function readParfumsCache(): string[] {
  if (!isBrowser()) return DEFAULT_PARFUMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PARFUMS_CACHE);
    if (!raw) return DEFAULT_PARFUMS;
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length > 0
      ? Array.from(new Set([...DEFAULT_PARFUMS, ...parsed]))
      : DEFAULT_PARFUMS;
  } catch {
    return DEFAULT_PARFUMS;
  }
}

function writeParfumsCache(parfums: string[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY_PARFUMS_CACHE,
      JSON.stringify(parfums)
    );
  } catch {
    // Ignore les erreurs de quota localStorage
  }
}

function mapDocToReleve(
  docId: string,
  data: Record<string, unknown>
): Releve {
  return {
    id: String(data.id ?? docId),
    parfum: String(data.parfum ?? "Pim's Orange"),
    prix: Number(data.prix ?? 0),
    format: String(data.format ?? '150 g'),
    nomMagasin: String(data.nomMagasin ?? 'Magasin'),
    enseigne: String(data.enseigne ?? 'Autre'),
    latitude: Number(data.latitude ?? 48.8566),
    longitude: Number(data.longitude ?? 2.3522),
    date: String(data.date ?? new Date().toISOString()),
    note: typeof data.note === 'string' && data.note ? data.note : undefined,
    clientId: typeof data.clientId === 'string' ? data.clientId : undefined,
  };
}

/** Retourne les derniers relevés en cache (lecture synchrone initiale) */
export function getReleves(): Releve[] {
  return readRelevesCache();
}

/** Force une lecture directe depuis le serveur Firestore (utile au réveil iOS / reconnexion) */
export async function refreshRelevesFromServer(): Promise<Releve[] | null> {
  try {
    const q = query(
      collection(db, RELEVES_COLLECTION),
      orderBy('date', 'desc')
    );
    const snapshot = await getDocsFromServer(q);
    const items = snapshot.docs
      .map((docSnap) =>
        mapDocToReleve(docSnap.id, docSnap.data() as Record<string, unknown>)
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    writeRelevesCache(items);
    return items;
  } catch {
    return null;
  }
}

/** Écoute en temps réel la collection Firestore `releves` avec reconnexion automatique */
export function subscribeReleves(
  onUpdate: (releves: Releve[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, RELEVES_COLLECTION),
    orderBy('date', 'desc')
  );

  let stopped = false;
  let unsubscribeSnapshot: (() => void) | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retryDelayMs = 2000;

  const attach = () => {
    if (stopped) return;

    unsubscribeSnapshot = onSnapshot(
      q,
      (snapshot) => {
        retryDelayMs = 2000;
        const items: Releve[] = snapshot.docs
          .map((docSnap) =>
            mapDocToReleve(
              docSnap.id,
              docSnap.data() as Record<string, unknown>
            )
          )
          .sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );

        writeRelevesCache(items);
        onUpdate(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, RELEVES_COLLECTION);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) {
            onError(wrapped);
          }
        }

        // Reconnexion automatique si le flux WebChannel a été coupé (4G, veille iOS)
        if (!stopped) {
          if (unsubscribeSnapshot) {
            unsubscribeSnapshot();
            unsubscribeSnapshot = null;
          }
          if (retryTimer) {
            clearTimeout(retryTimer);
          }
          retryTimer = setTimeout(() => {
            retryDelayMs = Math.min(30_000, retryDelayMs * 2);
            attach();
          }, retryDelayMs);
        }
      }
    );
  };

  attach();

  return () => {
    stopped = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

/** Enregistre un nouveau relevé dans Firestore (visible en direct sur tous les téléphones) */
export async function addReleve(releve: NouveauReleve): Promise<Releve> {
  const id = sanitizeId(generateId('rel'));
  const clientId = sanitizeId(releve.clientId ?? getDeviceClientId());
  const date = (releve.date ?? new Date().toISOString()).slice(0, 40);
  const prix = Math.min(100, Math.max(0.01, Math.round(releve.prix * 100) / 100));
  const noteTrimmed = releve.note?.trim().slice(0, 240);

  const payload: Record<string, unknown> = {
    id,
    parfum: releve.parfum.trim().slice(0, 80) || "Pim's Orange",
    prix,
    format: releve.format.trim().slice(0, 60) || '150 g',
    nomMagasin: releve.nomMagasin.trim().slice(0, 120),
    enseigne: releve.enseigne.trim().slice(0, 60) || 'Autre',
    latitude: Math.min(90, Math.max(-90, Number(releve.latitude))),
    longitude: Math.min(180, Math.max(-180, Number(releve.longitude))),
    date,
    clientId,
  };

  if (noteTrimmed) {
    payload.note = noteTrimmed;
  }

  const created: Releve = {
    id,
    parfum: payload.parfum as string,
    prix,
    format: payload.format as string,
    nomMagasin: payload.nomMagasin as string,
    enseigne: payload.enseigne as string,
    latitude: payload.latitude as number,
    longitude: payload.longitude as number,
    date,
    note: noteTrimmed || undefined,
    clientId,
  };

  // Mise à jour optimiste du cache local
  const cached = readRelevesCache();
  writeRelevesCache([created, ...cached.filter((r) => r.id !== id)]);

  try {
    await setDoc(doc(db, RELEVES_COLLECTION, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${RELEVES_COLLECTION}/${id}`);
  }

  return created;
}

/** Met à jour un relevé existant dans Firestore */
export async function updateReleve(
  id: string,
  data: Partial<Omit<Releve, 'id'>>
): Promise<void> {
  const cleanId = sanitizeId(id);
  const updatePayload: Record<string, unknown> = {};

  if (data.parfum !== undefined) {
    updatePayload.parfum = data.parfum.trim().slice(0, 80);
  }
  if (data.prix !== undefined) {
    updatePayload.prix = Math.min(
      100,
      Math.max(0.01, Math.round(data.prix * 100) / 100)
    );
  }
  if (data.format !== undefined) {
    updatePayload.format = data.format.trim().slice(0, 60);
  }
  if (data.nomMagasin !== undefined) {
    updatePayload.nomMagasin = data.nomMagasin.trim().slice(0, 120);
  }
  if (data.enseigne !== undefined) {
    updatePayload.enseigne = data.enseigne.trim().slice(0, 60);
  }
  if (data.note !== undefined) {
    updatePayload.note = data.note.trim().slice(0, 240);
  }

  const nextCache = readRelevesCache().map((item) =>
    item.id === cleanId ? { ...item, ...updatePayload } : item
  );
  writeRelevesCache(nextCache);

  try {
    await updateDoc(doc(db, RELEVES_COLLECTION, cleanId), updatePayload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${RELEVES_COLLECTION}/${cleanId}`
    );
  }
}

/** Supprime un relevé dans Firestore */
export async function deleteReleve(id: string): Promise<void> {
  const cleanId = sanitizeId(id);
  writeRelevesCache(readRelevesCache().filter((item) => item.id !== cleanId));

  try {
    await deleteDoc(doc(db, RELEVES_COLLECTION, cleanId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${RELEVES_COLLECTION}/${cleanId}`
    );
  }
}

/** Retourne la liste agrégée des magasins depuis le cache courant */
export function getMagasins(): MagasinResume[] {
  return groupRelevesByStore(getReleves());
}

/** Retourne les parfums connus (catalogue par défaut + ajouts communautaires en cache) */
export function getParfums(): string[] {
  return readParfumsCache();
}

/** Écoute en temps réel les nouveaux parfums ajoutés par la communauté */
export function subscribeParfums(
  onUpdate: (parfums: string[]) => void
): () => void {
  const q = query(
    collection(db, PARFUMS_COLLECTION),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const remoteNames = snapshot.docs
        .map((d) => String((d.data() as { nom?: string }).nom ?? '').trim())
        .filter(Boolean);

      const merged = Array.from(new Set([...DEFAULT_PARFUMS, ...remoteNames]));
      writeParfumsCache(merged);
      onUpdate(merged);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PARFUMS_COLLECTION);
      } catch {
        // Garde le catalogue par défaut en cas d'erreur réseau transitoire
      }
    }
  );
}

/** Ajoute un nouveau parfum au catalogue partagé dans Firestore */
export async function addParfum(nom: string): Promise<string[]> {
  const cleaned = nom.trim();
  const current = readParfumsCache();
  if (!cleaned) return current;

  const formatted = cleaned.toLowerCase().startsWith("pim's")
    ? cleaned.slice(0, 80)
    : `Pim's ${cleaned}`.slice(0, 80);

  if (current.some((p) => p.toLowerCase() === formatted.toLowerCase())) {
    return current;
  }

  const slug = sanitizeId(
    formatted
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
  );

  const next = [...current, formatted];
  writeParfumsCache(next);

  try {
    await setDoc(doc(db, PARFUMS_COLLECTION, slug), {
      id: slug,
      nom: formatted,
      createdAt: new Date().toISOString().slice(0, 40),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${PARFUMS_COLLECTION}/${slug}`
    );
  }

  return next;
}

function detectDevicePlatform(): string {
  if (typeof navigator === 'undefined') return 'Appareil';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad|Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'iPad';
  if (/Android/i.test(ua)) return 'Android';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  if (/Windows|Linux/i.test(ua)) return 'PC';
  return 'Navigateur';
}

function readDevicesCache(): DeviceProfile[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_DEVICES_CACHE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DeviceProfile[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDevicesCache(devices: DeviceProfile[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY_DEVICES_CACHE,
      JSON.stringify(devices)
    );
  } catch {
    // Ignore localStorage quota error
  }
}

function mapDocToDevice(
  docId: string,
  data: Record<string, unknown>
): DeviceProfile {
  return {
    id: String(data.id ?? docId),
    nom: typeof data.nom === 'string' ? data.nom : '',
    platform: typeof data.platform === 'string' ? data.platform : undefined,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
    lastSeenAt: typeof data.lastSeenAt === 'string' ? data.lastSeenAt : undefined,
  };
}

/** Retourne les correspondances appareil -> nom en cache */
export function getDevices(): DeviceProfile[] {
  return readDevicesCache();
}

/**
 * Enregistre automatiquement l'ID de cet appareil dans Firestore (`devices/{clientId}`)
 * sans jamais écraser le champ `nom` renseigné manuellement dans Firestore Console.
 */
export async function ensureDeviceRegistered(clientId: string): Promise<void> {
  if (!isBrowser()) return;
  const cleanId = sanitizeId(clientId);
  const now = new Date().toISOString().slice(0, 40);
  const platform = detectDevicePlatform();
  const ref = doc(db, DEVICES_COLLECTION, cleanId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: cleanId,
        nom: '',
        platform,
        createdAt: now,
        lastSeenAt: now,
      });
    } else {
      const existingData = snap.data() as Record<string, unknown>;
      const patch: Record<string, unknown> = {
        platform,
        lastSeenAt: now,
      };
      if (!existingData.id) patch.id = cleanId;
      if (!existingData.createdAt) patch.createdAt = now;
      if (typeof existingData.nom === 'string') {
        await updateDoc(ref, patch);
      }
    }
  } catch {
    // Ne bloque pas l'ouverture de l'app si hors ligne
  }
}

/** Force la lecture des noms d'appareils depuis le serveur Firestore */
export async function refreshDevicesFromServer(): Promise<DeviceProfile[] | null> {
  try {
    const snapshot = await getDocsFromServer(collection(db, DEVICES_COLLECTION));
    const items = snapshot.docs.map((docSnap) =>
      mapDocToDevice(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
    writeDevicesCache(items);
    return items;
  } catch {
    return null;
  }
}

/** Écoute en temps réel la collection Firestore `devices` (correspondance téléphone -> nom) */
export function subscribeDevices(
  onUpdate: (devices: DeviceProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  const colRef = collection(db, DEVICES_COLLECTION);
  let stopped = false;
  let unsubscribeSnapshot: (() => void) | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retryDelayMs = 2000;

  const attach = () => {
    if (stopped) return;
    unsubscribeSnapshot = onSnapshot(
      colRef,
      (snapshot) => {
        retryDelayMs = 2000;
        const items = snapshot.docs.map((docSnap) =>
          mapDocToDevice(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        writeDevicesCache(items);
        onUpdate(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, DEVICES_COLLECTION);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) {
            onError(wrapped);
          }
        }
        if (!stopped) {
          if (unsubscribeSnapshot) {
            unsubscribeSnapshot();
            unsubscribeSnapshot = null;
          }
          if (retryTimer) {
            clearTimeout(retryTimer);
          }
          retryTimer = setTimeout(() => {
            retryDelayMs = Math.min(30_000, retryDelayMs * 2);
            attach();
          }, retryDelayMs);
        }
      }
    );
  };

  attach();

  return () => {
    stopped = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}
