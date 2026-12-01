export type AppTab = 'map' | 'add' | 'catalog' | 'ranking' | 'profile';

export type PriceLevel = 'low' | 'medium' | 'high';

export interface Releve {
  id: string;
  parfum: string;
  prix: number;
  format: string;
  nomMagasin: string;
  enseigne: string;
  latitude: number;
  longitude: number;
  date: string; // ISO 8601
  note?: string;
  clientId?: string;
}

export type NouveauReleve = Omit<Releve, 'id' | 'date'> & {
  date?: string;
};

export interface MagasinResume {
  key: string;
  nomMagasin: string;
  enseigne: string;
  latitude: number;
  longitude: number;
  prixMin: number;
  prixMoyen: number;
  prixMax: number;
  nombreReleves: number;
  dernierReleveDate: string;
  priceLevel: PriceLevel;
  releves: Releve[];
}

export interface MagasinProche {
  id: string;
  nom: string;
  enseigne: string;
  categorie: string;
  latitude: number;
  longitude: number;
  distanceMetres: number;
  adresse?: string;
}

export interface ParfumStats {
  parfum: string;
  nombreReleves: number;
  prixMoyen: number | null;
  prixMin: number | null;
  prixMax: number | null;
  meilleurMagasin: {
    nomMagasin: string;
    enseigne: string;
    format: string;
    date: string;
  } | null;
}

export interface EnseigneStats {
  enseigne: string;
  prixMoyen: number;
  prixMin: number;
  nombreReleves: number;
  nombreMagasins: number;
}

export interface BadgeInfo {
  id: string;
  titre: string;
  description: string;
  debloque: boolean;
  progression: string;
  couleur: 'orange' | 'raspberry' | 'chocolate' | 'emerald';
}

export interface GeoPosition {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface SelectedStoreDraft {
  nomMagasin: string;
  enseigne: string;
  latitude: number;
  longitude: number;
  source: 'overpass' | 'manual' | 'map';
}

export interface DeviceProfile {
  id: string;
  nom: string;
  platform?: string;
  createdAt?: string;
  lastSeenAt?: string;
}

export interface ContributorStats {
  clientId: string;
  nom: string;
  isNamed: boolean;
  nombreReleves: number;
  magasinsVisites: number;
  bonsPlans: number;
  dernierReleveDate: string | null;
}
