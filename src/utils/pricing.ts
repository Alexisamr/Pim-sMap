import type {
  BadgeInfo,
  ContributorStats,
  DeviceProfile,
  EnseigneStats,
  MagasinProche,
  MagasinResume,
  ParfumStats,
  PriceLevel,
  Releve,
} from '../types';

/** Catalogue par défaut des parfums Pim's (modifiable par l'utilisateur) */
export const DEFAULT_PARFUMS: string[] = [
  "Pim's Orange",
  "Pim's Framboise",
  "Pim's Fraise",
  "Pim's Poire",
];

/** Formats / poids courants en rayon */
export const DEFAULT_FORMATS: string[] = [
  '150 g',
  '300 g',
  'Lot 2 × 150 g',
  'Format familial 450 g',
];

/** Enseignes de distribution courantes en France */
export const ENSEIGNES_LIST: string[] = [
  'Carrefour',
  'E.Leclerc',
  'Auchan',
  'Lidl',
  'Intermarché',
  'Monoprix',
  'Système U',
  'Franprix',
  'Casino',
  'Aldi',
  'Épicerie / Indépendant',
  'Autre',
];

/** Couleur signature associée à chaque parfum (utilisée avec des labels explicites) */
export function getParfumAccent(parfum: string): {
  bg: string;
  text: string;
  dot: string;
} {
  const lower = parfum.toLowerCase();
  if (lower.includes('framboise')) {
    return {
      bg: 'bg-[#FCE7EF] dark:bg-[#421526]',
      text: 'text-[#A61440] dark:text-[#FCA5C1]',
      dot: '#C81D4E',
    };
  }
  if (lower.includes('fraise')) {
    return {
      bg: 'bg-[#FEEAE6] dark:bg-[#461A16]',
      text: 'text-[#B91C1C] dark:text-[#FCA5A5]',
      dot: '#DC2626',
    };
  }
  if (lower.includes('poire')) {
    return {
      bg: 'bg-[#FEF9C3] dark:bg-[#42320B]',
      text: 'text-[#854D0E] dark:text-[#FDE047]',
      dot: '#EAB308',
    };
  }
  if (lower.includes('cerise')) {
    return {
      bg: 'bg-[#F9E6EE] dark:bg-[#3B1324]',
      text: 'text-[#9D174D] dark:text-[#F9A8D4]',
      dot: '#BE185D',
    };
  }
  // Orange ou parfum personnalisé par défaut
  return {
    bg: 'bg-[#FFF0E0] dark:bg-[#44210C]',
    text: 'text-[#B84400] dark:text-[#FDBA74]',
    dot: '#E85D04',
  };
}

/** Formate un prix en euros selon la locale française (ex: 1,79 €) */
export function formatPrix(prix: number): string {
  return `${prix.toFixed(2).replace('.', ',')} €`;
}

/** Formate une date ISO en libellé court lisible */
export function formatDateCourte(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** Normalise une clé de magasin pour regrouper les relevés d'un même point de vente */
export function buildStoreKey(nomMagasin: string, enseigne: string): string {
  return `${enseigne.trim().toLowerCase()}::${nomMagasin.trim().toLowerCase()}`;
}

/** Calcule la moyenne globale des prix sur tous les relevés */
export function calculateGlobalAverage(releves: Releve[]): number {
  if (releves.length === 0) return 0;
  const total = releves.reduce((sum, item) => sum + item.prix, 0);
  return Math.round((total / releves.length) * 100) / 100;
}

/**
 * Détermine la tranche de prix par rapport à la moyenne globale :
 * - 'low' (vert) : <= -7% sous la moyenne
 * - 'high' (rouge) : >= +7% au-dessus de la moyenne
 * - 'medium' (orange) : autour de la moyenne
 */
export function getPriceLevel(prix: number, globalAverage: number): PriceLevel {
  if (globalAverage <= 0) return 'medium';
  const ratio = prix / globalAverage;
  if (ratio <= 0.93) return 'low';
  if (ratio >= 1.07) return 'high';
  return 'medium';
}

export function getPriceLevelLabel(level: PriceLevel): string {
  switch (level) {
    case 'low':
      return 'Prix bas';
    case 'high':
      return 'Cher';
    default:
      return 'Moyen';
  }
}

/**
 * Vérifie si un prix saisi constitue un « Bon plan » (inférieur à la moyenne du parfum,
 * ou à la moyenne globale si le parfum n'a pas encore de relevés).
 */
export function evaluateGoodDeal(
  prix: number,
  releves: Releve[],
  parfum?: string
): {
  isBonPlan: boolean;
  referenceAverage: number | null;
  savingsEuros: number;
  savingsPercent: number;
  scopeLabel: string;
} {
  if (!Number.isFinite(prix) || prix <= 0 || releves.length === 0) {
    return {
      isBonPlan: false,
      referenceAverage: null,
      savingsEuros: 0,
      savingsPercent: 0,
      scopeLabel: 'moyenne',
    };
  }

  const parfumReleves = parfum
    ? releves.filter((r) => r.parfum.toLowerCase() === parfum.toLowerCase())
    : [];

  const sample = parfumReleves.length > 0 ? parfumReleves : releves;
  const avg = calculateGlobalAverage(sample);
  const scopeLabel =
    parfumReleves.length > 0 ? `moyenne ${parfum}` : 'moyenne globale';

  if (avg <= 0 || prix >= avg) {
    return {
      isBonPlan: false,
      referenceAverage: avg,
      savingsEuros: 0,
      savingsPercent: 0,
      scopeLabel,
    };
  }

  const savingsEuros = Math.round((avg - prix) * 100) / 100;
  const savingsPercent = Math.round(((avg - prix) / avg) * 100);

  return {
    isBonPlan: savingsEuros >= 0.05,
    referenceAverage: avg,
    savingsEuros,
    savingsPercent,
    scopeLabel,
  };
}

/** Regroupe les relevés par magasin pour alimenter la carte et les classements */
export function groupRelevesByStore(releves: Releve[]): MagasinResume[] {
  const globalAvg = calculateGlobalAverage(releves);
  const map = new Map<string, Releve[]>();

  for (const r of releves) {
    const key = buildStoreKey(r.nomMagasin, r.enseigne);
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }

  const stores: MagasinResume[] = [];
  for (const [key, items] of map.entries()) {
    const sortedByDate = [...items].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const prixList = items.map((i) => i.prix);
    const prixMin = Math.min(...prixList);
    const prixMax = Math.max(...prixList);
    const prixMoyen =
      Math.round((prixList.reduce((s, p) => s + p, 0) / prixList.length) * 100) /
      100;
    const latest = sortedByDate[0];

    stores.push({
      key,
      nomMagasin: latest.nomMagasin,
      enseigne: latest.enseigne,
      latitude: latest.latitude,
      longitude: latest.longitude,
      prixMin,
      prixMoyen,
      prixMax,
      nombreReleves: items.length,
      dernierReleveDate: latest.date,
      priceLevel: getPriceLevel(prixMin, globalAvg),
      releves: sortedByDate,
    });
  }

  return stores.sort((a, b) => a.prixMin - b.prixMin);
}

/** Calcule les statistiques du catalogue pour chaque parfum */
export function computeCatalogStats(
  parfums: string[],
  releves: Releve[]
): ParfumStats[] {
  // Inclure aussi les parfums présents dans les relevés même s'ils ont été retirés du catalogue
  const allNames = Array.from(
    new Set([...parfums, ...releves.map((r) => r.parfum)])
  );

  return allNames.map((parfum) => {
    const matching = releves.filter(
      (r) => r.parfum.toLowerCase() === parfum.toLowerCase()
    );

    if (matching.length === 0) {
      return {
        parfum,
        nombreReleves: 0,
        prixMoyen: null,
        prixMin: null,
        prixMax: null,
        meilleurMagasin: null,
      };
    }

    const sortedByPrice = [...matching].sort((a, b) => a.prix - b.prix);
    const best = sortedByPrice[0];
    const worst = sortedByPrice[sortedByPrice.length - 1];
    const avg = calculateGlobalAverage(matching);

    return {
      parfum,
      nombreReleves: matching.length,
      prixMoyen: avg,
      prixMin: best.prix,
      prixMax: worst.prix,
      meilleurMagasin: {
        nomMagasin: best.nomMagasin,
        enseigne: best.enseigne,
        format: best.format,
        date: best.date,
      },
    };
  });
}

/** Calcule le Top 10 moins chers, Top 10 plus chers, moyenne globale et moyennes par enseigne */
export function computeRankings(releves: Releve[]): {
  globalAverage: number;
  cheapestTop10: MagasinResume[];
  expensiveTop10: MagasinResume[];
  byEnseigne: EnseigneStats[];
} {
  const globalAverage = calculateGlobalAverage(releves);
  const stores = groupRelevesByStore(releves);

  const cheapestTop10 = [...stores]
    .sort((a, b) => a.prixMin - b.prixMin || a.prixMoyen - b.prixMoyen)
    .slice(0, 10);

  const expensiveTop10 = [...stores]
    .sort((a, b) => b.prixMoyen - a.prixMoyen || b.prixMax - a.prixMax)
    .slice(0, 10);

  const enseigneMap = new Map<string, Releve[]>();
  for (const r of releves) {
    const key = r.enseigne || 'Autre';
    const list = enseigneMap.get(key) ?? [];
    list.push(r);
    enseigneMap.set(key, list);
  }

  const byEnseigne: EnseigneStats[] = Array.from(enseigneMap.entries())
    .map(([enseigne, items]) => {
      const storeKeys = new Set(
        items.map((i) => buildStoreKey(i.nomMagasin, i.enseigne))
      );
      return {
        enseigne,
        prixMoyen: calculateGlobalAverage(items),
        prixMin: Math.min(...items.map((i) => i.prix)),
        nombreReleves: items.length,
        nombreMagasins: storeKeys.size,
      };
    })
    .sort((a, b) => a.prixMoyen - b.prixMoyen);

  return {
    globalAverage,
    cheapestTop10,
    expensiveTop10,
    byEnseigne,
  };
}

/** Correspondances appareil -> prénom pré-configurées (complétées/surchargées par Firestore `devices`) */
export const PREDEFINED_DEVICE_NAMES: Record<string, string> = {
  'b464eaee-fddf-4af0-95e9-7cc616c8da61': 'Alexis',
};

/** Résout le nom d'affichage d'un téléphone à partir de Firestore `devices` ou des appareils pré-configurés */
export function resolveAuthorName(
  clientId: string | undefined,
  devices: DeviceProfile[]
): { nom: string; isNamed: boolean } {
  if (!clientId) {
    return { nom: 'Anonyme', isNamed: false };
  }
  const match = devices.find((d) => d.id === clientId);
  const trimmed = match?.nom?.trim();
  if (trimmed) {
    return { nom: trimmed, isNamed: true };
  }
  const predefined = PREDEFINED_DEVICE_NAMES[clientId];
  if (predefined) {
    return { nom: predefined, isNamed: true };
  }
  const suffix = clientId.slice(-4).toUpperCase();
  return { nom: `Appareil · ${suffix}`, isNamed: false };
}

/** Calcule le classement des contributeurs par nombre de relevés, magasins et bons plans */
export function computeContributorRankings(
  releves: Releve[],
  devices: DeviceProfile[]
): ContributorStats[] {
  const globalAvg = calculateGlobalAverage(releves);
  const byClient = new Map<
    string,
    {
      releves: Releve[];
      stores: Set<string>;
      bonsPlans: number;
      latestDate: string | null;
    }
  >();

  for (const id of Object.keys(PREDEFINED_DEVICE_NAMES)) {
    byClient.set(id, {
      releves: [],
      stores: new Set<string>(),
      bonsPlans: 0,
      latestDate: null,
    });
  }

  for (const dev of devices) {
    if (dev.id && dev.nom?.trim()) {
      byClient.set(dev.id, {
        releves: [],
        stores: new Set<string>(),
        bonsPlans: 0,
        latestDate: null,
      });
    }
  }

  for (const rel of releves) {
    const key = rel.clientId || 'anonyme';
    const entry = byClient.get(key) ?? {
      releves: [],
      stores: new Set<string>(),
      bonsPlans: 0,
      latestDate: null,
    };
    entry.releves.push(rel);
    entry.stores.add(buildStoreKey(rel.nomMagasin, rel.enseigne));
    const isGoodDeal =
      (rel.note && /promo|sold|remise|réduc|bon plan/i.test(rel.note)) ||
      (globalAvg > 0 && rel.prix < globalAvg * 0.93);
    if (isGoodDeal) {
      entry.bonsPlans += 1;
    }
    if (
      !entry.latestDate ||
      new Date(rel.date).getTime() > new Date(entry.latestDate).getTime()
    ) {
      entry.latestDate = rel.date;
    }
    byClient.set(key, entry);
  }

  const list: ContributorStats[] = [];
  for (const [clientId, entry] of byClient.entries()) {
    const resolved =
      clientId === 'anonyme'
        ? { nom: 'Anonyme', isNamed: false }
        : resolveAuthorName(clientId, devices);

    list.push({
      clientId,
      nom: resolved.nom,
      isNamed: resolved.isNamed,
      nombreReleves: entry.releves.length,
      magasinsVisites: entry.stores.size,
      bonsPlans: entry.bonsPlans,
      dernierReleveDate: entry.latestDate,
    });
  }

  return list.sort(
    (a, b) =>
      b.nombreReleves - a.nombreReleves ||
      b.magasinsVisites - a.magasinsVisites ||
      b.bonsPlans - a.bonsPlans ||
      a.nom.localeCompare(b.nom, 'fr')
  );
}

/** Calcule les badges ludiques de l'utilisateur à partir de ses relevés */
export function computeBadges(releves: Releve[]): BadgeInfo[] {
  const globalAvg = calculateGlobalAverage(releves);
  const uniqueStores = new Set(
    releves.map((r) => buildStoreKey(r.nomMagasin, r.enseigne))
  ).size;
  const uniqueParfums = new Set(releves.map((r) => r.parfum.toLowerCase())).size;
  const promoOrLowCount = releves.filter(
    (r) =>
      (r.note && /promo|sold|remise|réduc|bon plan/i.test(r.note)) ||
      (globalAvg > 0 && r.prix < globalAvg * 0.93)
  ).length;

  return [
    {
      id: 'first-pims',
      titre: "Premier Pim's",
      description: 'Enregistrer son tout premier relevé de prix.',
      debloque: releves.length >= 1,
      progression: `${Math.min(releves.length, 1)}/1 relevé`,
      couleur: 'orange',
    },
    {
      id: 'promo-hunter',
      titre: 'Chasseur de promos',
      description: 'Repérer 3 bons plans ou promotions en rayon.',
      debloque: promoOrLowCount >= 3,
      progression: `${Math.min(promoOrLowCount, 3)}/3 bons plans`,
      couleur: 'emerald',
    },
    {
      id: 'flavor-collector',
      titre: 'Gourmet curieux',
      description: 'Relever les prix de 4 parfums différents.',
      debloque: uniqueParfums >= 4,
      progression: `${Math.min(uniqueParfums, 4)}/4 parfums`,
      couleur: 'raspberry',
    },
    {
      id: 'five-stores',
      titre: 'Explorateur local',
      description: 'Visiter 5 magasins différents.',
      debloque: uniqueStores >= 5,
      progression: `${Math.min(uniqueStores, 5)}/5 magasins`,
      couleur: 'chocolate',
    },
    {
      id: 'ten-stores',
      titre: '10 magasins',
      description: 'Cartographier les Pim’s dans 10 points de vente.',
      debloque: uniqueStores >= 10,
      progression: `${Math.min(uniqueStores, 10)}/10 magasins`,
      couleur: 'orange',
    },
    {
      id: 'twenty-releves',
      titre: 'Ambassadeur LU-dique',
      description: 'Atteindre 20 relevés enregistrés.',
      debloque: releves.length >= 20,
      progression: `${Math.min(releves.length, 20)}/20 relevés`,
      couleur: 'raspberry',
    },
  ];
}

/** Distance entre deux points GPS en mètres (formule de Haversine) */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/** Déduit l'enseigne française connue à partir du nom ou tag brand OpenStreetMap */
export function inferEnseigneFromName(name: string, brand?: string): string {
  const combined = `${brand ?? ''} ${name}`.toLowerCase();
  if (combined.includes('carrefour')) return 'Carrefour';
  if (combined.includes('leclerc')) return 'E.Leclerc';
  if (combined.includes('auchan')) return 'Auchan';
  if (combined.includes('lidl')) return 'Lidl';
  if (combined.includes('intermarch')) return 'Intermarché';
  if (combined.includes('monoprix') || combined.includes("monop'")) return 'Monoprix';
  if (
    combined.includes('super u') ||
    combined.includes('hyper u') ||
    combined.includes('u express') ||
    combined.includes('système u')
  ) {
    return 'Système U';
  }
  if (combined.includes('franprix')) return 'Franprix';
  if (combined.includes('casino') || combined.includes('spar') || combined.includes('vival')) {
    return 'Casino';
  }
  if (combined.includes('aldi')) return 'Aldi';
  return 'Épicerie / Indépendant';
}

export interface OverpassElementRaw {
  id: number;
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const SHOP_TYPE_LABELS: Record<string, string> = {
  supermarket: 'Supermarché',
  hypermarket: 'Hypermarché',
  convenience: 'Supérette / Épicerie',
  bakery: 'Boulangerie',
  grocery: 'Épicerie',
  department_store: 'Grand magasin',
  general: 'Commerce général',
  kiosk: 'Kiosque',
  mall: 'Centre commercial',
  confectionery: 'Confiserie',
  discount: 'Magasin discount',
  variety_store: 'Magasin de proximité',
  food: 'Alimentation',
  marketplace: 'Marché',
};

/** Transforme la réponse JSON d'Overpass en liste triée de magasins proches */
export function parseOverpassShops(
  elements: OverpassElementRaw[],
  userLat: number,
  userLon: number
): MagasinProche[] {
  const results: MagasinProche[] = [];
  const seen = new Set<string>();

  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined) continue;

    const tags = el.tags ?? {};
    const rawName =
      tags.name ||
      tags.brand ||
      tags.short_name ||
      tags.official_name ||
      tags.operator;
    if (!rawName) continue;

    const enseigne = inferEnseigneFromName(rawName, tags.brand);
    const dedupeKey = `${rawName.toLowerCase()}::${Math.round(lat * 10000)}::${Math.round(lon * 10000)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const adresseParts = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean);
    const distanceMetres = calculateDistanceMeters(userLat, userLon, lat, lon);
    const shopType = tags.shop ?? tags.amenity ?? tags.building ?? '';

    results.push({
      id: `${el.type}-${el.id}`,
      nom: rawName.trim(),
      enseigne,
      categorie: SHOP_TYPE_LABELS[shopType] ?? 'Commerce alimentaire',
      latitude: lat,
      longitude: lon,
      distanceMetres,
      adresse: adresseParts.length > 0 ? adresseParts.join(' ') : undefined,
    });
  }

  return results.sort((a, b) => a.distanceMetres - b.distanceMetres);
}
