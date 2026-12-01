import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Loader2,
  MapPin,
  RefreshCw,
  Store,
} from 'lucide-react';
import type {
  GeoPosition,
  MagasinProche,
  SelectedStoreDraft,
} from '../types';
import { ENSEIGNES_LIST } from '../utils/pricing';
import {
  DEFAULT_FALLBACK_POSITION,
  requestUserLocation,
} from '../services/geolocationService';
import { fetchNearbyStores } from '../services/overpassService';

interface StorePickerProps {
  selectedStore: SelectedStoreDraft | null;
  onSelectStore: (store: SelectedStoreDraft) => void;
  knownStores: {
    nomMagasin: string;
    enseigne: string;
    latitude: number;
    longitude: number;
  }[];
  userPosition: GeoPosition | null;
  onPositionResolved: (pos: GeoPosition) => void;
}

/**
 * Composant de sélection du magasin :
 * 1. Demande la localisation (GPS + repli 4G/Wi-Fi en intérieur) et interroge Overpass
 * 2. Affiche « Tu es chez : [nom] » avec possibilité de changer parmi les commerces proches
 * 3. Laisse toujours le bouton « Saisir manuellement » replié par défaut pour garder l'écran épuré
 */
export const StorePicker: React.FC<StorePickerProps> = ({
  selectedStore,
  onSelectStore,
  knownStores,
  userPosition,
  onPositionResolved,
}) => {
  const [detecting, setDetecting] = useState(false);
  const [nearbyShops, setNearbyShops] = useState<MagasinProche[]>([]);
  const [detectedDistance, setDetectedDistance] = useState<number | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [showPickerList, setShowPickerList] = useState(false);
  const [manualMode, setManualMode] = useState(false);

  const [manualName, setManualName] = useState(selectedStore?.nomMagasin ?? '');
  const [manualEnseigne, setManualEnseigne] = useState(
    selectedStore?.enseigne ?? 'Carrefour'
  );
  const [manualError, setManualError] = useState<string | null>(null);

  const runDetection = async () => {
    setDetecting(true);
    setStatusError(null);

    const geo = await requestUserLocation();
    if (!geo.position) {
      setDetecting(false);
      setStatusError(
        geo.errorMessage ??
          'Localisation indisponible. Utilisez « Saisir manuellement » si besoin.'
      );
      return;
    }

    onPositionResolved(geo.position);

    const overpass = await fetchNearbyStores(
      geo.position.latitude,
      geo.position.longitude,
      220
    );
    setDetecting(false);

    if (overpass.error) {
      setStatusError(
        `${overpass.error} Vous pouvez réessayer ou utiliser « Saisir manuellement ».`
      );
      return;
    }

    setNearbyShops(overpass.shops);

    if (overpass.shops.length > 0) {
      const closest = overpass.shops[0];
      setDetectedDistance(closest.distanceMetres);
      onSelectStore({
        nomMagasin: closest.nom,
        enseigne: closest.enseigne,
        latitude: closest.latitude,
        longitude: closest.longitude,
        source: 'overpass',
      });
      setManualMode(false);
      setShowPickerList(false);
    } else {
      setDetectedDistance(null);
      setStatusError(
        'Aucun commerce détecté à proximité immédiate. Réessayez ou touchez « Saisir manuellement ».'
      );
    }
  };

  // Lance la détection automatique à l'ouverture si aucun magasin n'a été pré-sélectionné depuis la carte
  useEffect(() => {
    if (!selectedStore) {
      void runDetection();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleApplyManual = () => {
    const cleaned = manualName.trim();
    if (!cleaned) {
      setManualError('Indiquez le nom du magasin avant de continuer.');
      return;
    }
    setManualError(null);
    setStatusError(null);
    const coords = userPosition ?? DEFAULT_FALLBACK_POSITION;
    setDetectedDistance(null);
    onSelectStore({
      nomMagasin: cleaned,
      enseigne: manualEnseigne,
      latitude: coords.latitude,
      longitude: coords.longitude,
      source: 'manual',
    });
    setManualMode(false);
    setShowPickerList(false);
  };

  return (
    <section
      aria-label="Sélection du magasin"
      className="rounded-3xl border border-[#ECDCC9] bg-white p-5 shadow-xs dark:border-[#3D2920] dark:bg-[#241712]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#7A5B4B] dark:text-[#C8AE9E]">
            Localisation du magasin
          </p>
          {detecting ? (
            <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
              <Loader2 className="h-4 w-4 animate-spin text-[#D94E04]" />
              <span>Détection automatique du magasin...</span>
            </div>
          ) : selectedStore ? (
            <h2 className="mt-1 font-display text-lg font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
              Tu es chez :{' '}
              <span className="text-[#D94E04] dark:text-[#FB923C]">
                {selectedStore.nomMagasin}
              </span>
            </h2>
          ) : (
            <h2 className="mt-1 font-display text-lg font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
              Choisis ton magasin
            </h2>
          )}
          {selectedStore && !detecting && (
            <p className="mt-0.5 text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
              Enseigne : {selectedStore.enseigne}
              {selectedStore.source === 'overpass' && detectedDistance !== null
                ? ` · à ${detectedDistance} m`
                : selectedStore.source === 'overpass'
                ? ' · Détecté automatiquement'
                : selectedStore.source === 'map'
                ? ' · Sélectionné depuis la carte'
                : ' · Saisie manuelle'}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void runDetection()}
          disabled={detecting}
          aria-label="Relancer la détection automatique du magasin"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-2xl border border-[#E7D5C1] bg-[#FFF9F0] text-[#4A2518] transition-colors hover:bg-[#FCEAD5] disabled:opacity-50 dark:border-[#493227] dark:bg-[#312018] dark:text-[#FAF0E6] dark:hover:bg-[#3F2A20]"
        >
          <RefreshCw className={`h-4 w-4 ${detecting ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Message d'erreur GPS / Overpass / Hors-ligne */}
      {statusError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-2xl bg-[#FFF3E6] px-3.5 py-3 text-xs leading-relaxed text-[#8C3B0B] dark:bg-[#3A2114] dark:text-[#FDBA74]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusError}</span>
        </div>
      )}

      {/* Actions rapides : changer de commerce proche ou ouvrir la saisie manuelle */}
      <div className="mt-4 flex flex-wrap gap-2">
        {nearbyShops.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setShowPickerList((prev) => !prev);
              setManualMode(false);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#E7D5C1] bg-[#FFF9F0] px-3.5 py-2 text-xs font-semibold text-[#3D241B] transition-colors hover:bg-[#FCEAD5] dark:border-[#493227] dark:bg-[#2F1E17] dark:text-[#FAF0E6] dark:hover:bg-[#3D281F]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#D94E04]" />
            <span>
              {showPickerList
                ? 'Masquer les commerces proches'
                : `Autre commerce proche (${nearbyShops.length})`}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setManualMode((prev) => !prev);
            setShowPickerList(false);
            if (!manualName && selectedStore) {
              setManualName(selectedStore.nomMagasin);
              setManualEnseigne(selectedStore.enseigne);
            }
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#E7D5C1] bg-[#FFF9F0] px-3.5 py-2 text-xs font-semibold text-[#3D241B] transition-colors hover:bg-[#FCEAD5] dark:border-[#493227] dark:bg-[#2F1E17] dark:text-[#FAF0E6] dark:hover:bg-[#3D281F]"
        >
          <Edit3 className="h-3.5 w-3.5 text-[#C81D4E]" />
          <span>
            {manualMode ? 'Fermer la saisie manuelle' : 'Saisir manuellement'}
          </span>
        </button>
      </div>

      {/* Liste des commerces trouvés par Overpass */}
      {showPickerList && nearbyShops.length > 0 && (
        <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pt-1">
          {nearbyShops.map((shop) => {
            const isActive = selectedStore?.nomMagasin === shop.nom;
            return (
              <button
                key={shop.id}
                type="button"
                onClick={() => {
                  setStatusError(null);
                  setDetectedDistance(shop.distanceMetres);
                  onSelectStore({
                    nomMagasin: shop.nom,
                    enseigne: shop.enseigne,
                    latitude: shop.latitude,
                    longitude: shop.longitude,
                    source: 'overpass',
                  });
                  setShowPickerList(false);
                }}
                className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-[#D94E04] bg-[#FFF2E4] dark:border-[#FB923C] dark:bg-[#3A2216]'
                    : 'border-[#F0E3D3] bg-[#FFFBF6] hover:bg-[#FAF0E3] dark:border-[#3A271E] dark:bg-[#1E1410] dark:hover:bg-[#2B1D17]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                    {shop.nom}
                  </p>
                  <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                    {shop.enseigne} · {shop.categorie} · à {shop.distanceMetres} m
                  </p>
                </div>
                {isActive && <Check className="h-4 w-4 shrink-0 text-[#D94E04]" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Mode saisie manuelle (ouvert uniquement à la demande de l'utilisateur) */}
      {manualMode && (
        <div className="mt-4 space-y-3 border-t border-[#F2E6D8] pt-4 dark:border-[#3A271E]">
          <div>
            <label
              htmlFor="manual-store-name"
              className="block text-xs font-semibold text-[#4A2518] dark:text-[#EAD8CC]"
            >
              Nom du magasin
            </label>
            <input
              id="manual-store-name"
              type="text"
              value={manualName}
              onChange={(e) => {
                setManualName(e.target.value);
                if (manualError) setManualError(null);
              }}
              placeholder="Ex. Carrefour City Bastille"
              className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#DFCBB5] bg-[#FFFDF9] px-3.5 text-base md:text-sm text-[#2E1A14] placeholder:text-[#A48878] focus:border-[#D94E04] focus:outline-none focus:ring-2 focus:ring-[#D94E04]/20 dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
            />
            {manualError && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                {manualError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="manual-store-enseigne"
              className="block text-xs font-semibold text-[#4A2518] dark:text-[#EAD8CC]"
            >
              Enseigne
            </label>
            <select
              id="manual-store-enseigne"
              value={manualEnseigne}
              onChange={(e) => setManualEnseigne(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#DFCBB5] bg-[#FFFDF9] px-3.5 text-base md:text-sm text-[#2E1A14] focus:border-[#D94E04] focus:outline-none focus:ring-2 focus:ring-[#D94E04]/20 dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
            >
              {ENSEIGNES_LIST.map((ens) => (
                <option key={ens} value={ens}>
                  {ens}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleApplyManual}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#4A2518] px-4 py-2.5 text-sm font-semibold text-[#FFF9F0] transition-colors hover:bg-[#361A10] dark:bg-[#E85D04] dark:text-white dark:hover:bg-[#C84D03]"
          >
            <Store className="h-4 w-4" />
            <span>Valider ce magasin</span>
          </button>

          {knownStores.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-medium text-[#7A5B4B] dark:text-[#C8AE9E]">
                Ou choisir un magasin déjà référencé :
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {knownStores.slice(0, 6).map((ks) => (
                  <button
                    key={`${ks.enseigne}-${ks.nomMagasin}`}
                    type="button"
                    onClick={() => {
                      setStatusError(null);
                      setDetectedDistance(null);
                      onSelectStore({
                        nomMagasin: ks.nomMagasin,
                        enseigne: ks.enseigne,
                        latitude: ks.latitude,
                        longitude: ks.longitude,
                        source: 'manual',
                      });
                      setManualName(ks.nomMagasin);
                      setManualEnseigne(ks.enseigne);
                      setManualMode(false);
                    }}
                    className="min-h-[40px] rounded-xl border border-[#E7D5C1] bg-[#FFF9F0] px-3 py-1.5 text-xs font-medium text-[#4A2518] hover:bg-[#FCEAD5] dark:border-[#493227] dark:bg-[#2F1E17] dark:text-[#FAF0E6] dark:hover:bg-[#3D281F]"
                  >
                    {ks.nomMagasin}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
