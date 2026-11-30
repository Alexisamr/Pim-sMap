import type { MagasinProche } from '../types';
import {
  parseOverpassShops,
  type OverpassElementRaw,
} from '../utils/pricing';

/**
 * Service de détection des commerces proches via l'API Overpass d'OpenStreetMap (gratuite, sans clé).
 * Optimisé pour fonctionner à l'intérieur d'un magasin en 4G :
 * - Recherche les nœuds, bâtiments et relations (supermarchés, hypermarchés, épiceries, boulangeries, marchés)
 * - Cherche dans un rayon de 220 m (pour couvrir les grands magasins et l'imprécision 4G en intérieur)
 *   puis élargit automatiquement à 450 m si rien n'est trouvé
 * - Bascule automatiquement entre plusieurs miroirs Overpass fiables
 */

const PRIMARY_OVERPASS_URL =
  (import.meta.env.VITE_OVERPASS_API_URL as string | undefined)?.trim() ||
  'https://overpass-api.de/api/interpreter';

const MIRROR_OVERPASS_URLS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

export interface OverpassResult {
  shops: MagasinProche[];
  radiusUsed?: number;
  error?: string;
}

function buildOverpassQuery(lat: number, lon: number, radiusMeters: number): string {
  const shopRegex =
    'supermarket|hypermarket|convenience|bakery|grocery|department_store|general|kiosk|mall|confectionery|discount|variety_store|food|deli|greengrocer';
  return `
[out:json][timeout:6];
(
  node["shop"~"${shopRegex}"](around:${radiusMeters},${lat},${lon});
  way["shop"~"${shopRegex}"](around:${radiusMeters},${lat},${lon});
  relation["shop"~"${shopRegex}"](around:${radiusMeters},${lat},${lon});
  node["amenity"="marketplace"](around:${radiusMeters},${lat},${lon});
  way["amenity"="marketplace"](around:${radiusMeters},${lat},${lon});
  way["building"="supermarket"](around:${radiusMeters},${lat},${lon});
);
out center tags;
`.trim();
}

async function queryEndpoint(
  url: string,
  query: string,
  timeoutMs: number
): Promise<OverpassElementRaw[]> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        Accept: 'application/json',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { elements?: OverpassElementRaw[] };
    return Array.isArray(payload.elements) ? payload.elements : [];
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchWithMirrors(
  latitude: number,
  longitude: number,
  radiusMeters: number
): Promise<{ shops: MagasinProche[]; lastError: unknown }> {
  const query = buildOverpassQuery(latitude, longitude, radiusMeters);
  const endpoints = Array.from(
    new Set([PRIMARY_OVERPASS_URL, ...MIRROR_OVERPASS_URLS])
  );

  let lastError: unknown = null;
  for (const endpoint of endpoints) {
    try {
      const elements = await queryEndpoint(endpoint, query, 6500);
      const shops = parseOverpassShops(elements, latitude, longitude);
      return { shops, lastError: null };
    } catch (err) {
      lastError = err;
    }
  }

  return { shops: [], lastError };
}

/**
 * Recherche les commerces autour des coordonnées GPS.
 * Cherche d'abord à 220 m (adapté aux grands supermarchés et à la 4G en intérieur),
 * puis élargit à 450 m si aucun commerce n'est renvoyé.
 */
export async function fetchNearbyStores(
  latitude: number,
  longitude: number,
  radiusMeters = 220
): Promise<OverpassResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      shops: [],
      error:
        'Pas de connexion Internet : impossible de détecter automatiquement les magasins.',
    };
  }

  const primaryAttempt = await fetchWithMirrors(latitude, longitude, radiusMeters);
  if (primaryAttempt.lastError === null && primaryAttempt.shops.length > 0) {
    return { shops: primaryAttempt.shops, radiusUsed: radiusMeters };
  }

  // Si l'API a répondu sans erreur mais 0 résultat à 220 m, élargir une fois à 450 m
  if (primaryAttempt.lastError === null && primaryAttempt.shops.length === 0) {
    const widerRadius = Math.max(450, radiusMeters * 2);
    const widerAttempt = await fetchWithMirrors(latitude, longitude, widerRadius);
    if (widerAttempt.lastError === null) {
      return { shops: widerAttempt.shops, radiusUsed: widerRadius };
    }
  }

  if (primaryAttempt.lastError !== null) {
    const isTimeout =
      primaryAttempt.lastError instanceof DOMException &&
      primaryAttempt.lastError.name === 'AbortError';

    return {
      shops: [],
      error: isTimeout
        ? 'La détection OpenStreetMap met un peu de temps sur le réseau mobile.'
        : 'Impossible de joindre OpenStreetMap pour le moment.',
    };
  }

  return { shops: [], radiusUsed: radiusMeters };
}
