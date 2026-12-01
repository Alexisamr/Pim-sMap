import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
} from 'react-leaflet';
import {
  Crosshair,
  MapPin,
  Plus,
  Store,
  X,
} from 'lucide-react';
import type {
  DeviceProfile,
  GeoPosition,
  MagasinResume,
  PriceLevel,
  Releve,
  SelectedStoreDraft,
} from '../types';
import {
  calculateGlobalAverage,
  formatDateCourte,
  formatPrix,
  getParfumAccent,
  getPriceLevelLabel,
  groupRelevesByStore,
  resolveAuthorName,
} from '../utils/pricing';
import { DEFAULT_FALLBACK_POSITION } from '../services/geolocationService';

interface MapViewProps {
  releves: Releve[];
  parfums: string[];
  devices?: DeviceProfile[];
  userPosition: GeoPosition | null;
  geoError: string | null;
  geoLoading: boolean;
  onRequestLocation: () => void;
  onAddPrice: (store?: SelectedStoreDraft) => void;
}

const TILE_URL =
  (import.meta.env.VITE_MAP_TILE_URL as string | undefined)?.trim() ||
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Retourne les couleurs du marqueur de prix selon la position par rapport à la moyenne */
function getMarkerPalette(level: PriceLevel): {
  bg: string;
  border: string;
  text: string;
} {
  switch (level) {
    case 'low':
      return { bg: '#15803D', border: '#FFFFFF', text: '#FFFFFF' };
    case 'high':
      return { bg: '#B91C1C', border: '#FFFFFF', text: '#FFFFFF' };
    default:
      return { bg: '#D96B00', border: '#FFFFFF', text: '#FFFFFF' };
  }
}

/** Construit un marqueur Leaflet DivIcon affichant le prix le plus bas du magasin */
function createPriceMarkerIcon(
  prixMin: number,
  level: PriceLevel,
  isSelected: boolean
): L.DivIcon {
  const { bg, border, text } = getMarkerPalette(level);
  const priceText = formatPrix(prixMin);
  const scale = isSelected ? 'transform: scale(1.12);' : '';
  const ring = isSelected
    ? 'box-shadow: 0 0 0 4px rgba(232,93,4,0.35), 0 6px 14px rgba(0,0,0,0.28);'
    : 'box-shadow: 0 4px 10px rgba(46,26,20,0.28);';

  return L.divIcon({
    className: 'pims-price-marker',
    iconSize: [74, 34],
    iconAnchor: [37, 34],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transition:transform 180ms cubic-bezier(0.16,1,0.3,1);${scale}">
        <div style="background:${bg};color:${text};border:2px solid ${border};border-radius:14px;padding:3px 9px;font-weight:700;font-size:12px;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums;${ring}">
          ${priceText}
        </div>
        <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${bg};margin-top:-1px;"></div>
      </div>
    `,
  });
}

/** Pastille bleue pour la position GPS de l'utilisateur */
const userLocationIcon = L.divIcon({
  className: 'pims-user-marker',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `
    <div style="width:26px;height:26px;border-radius:9999px;background:rgba(37,99,235,0.22);display:flex;align-items:center;justify-content:center;">
      <div style="width:14px;height:14px;border-radius:9999px;background:#2563EB;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(37,99,235,0.5);"></div>
    </div>
  `,
});

/** Composant interne Leaflet pour recentrer la carte en douceur */
const MapController: React.FC<{
  center: [number, number] | null;
  zoom?: number;
}> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom ?? map.getZoom(), { duration: 0.6 });
    }
  }, [center, zoom, map]);
  return null;
};

export const MapView: React.FC<MapViewProps> = ({
  releves,
  parfums,
  devices = [],
  userPosition,
  geoError,
  geoLoading,
  onRequestLocation,
  onAddPrice,
}) => {
  const [selectedParfum, setSelectedParfum] = useState<string>('ALL');
  const [selectedStoreKey, setSelectedStoreKey] = useState<string | null>(null);
  const [flyTarget, setFlyTarget] = useState<{
    coords: [number, number];
    zoom?: number;
    seq: number;
  } | null>(null);

  const filteredReleves = useMemo(() => {
    if (selectedParfum === 'ALL') return releves;
    return releves.filter((r) => r.parfum === selectedParfum);
  }, [releves, selectedParfum]);

  const globalAvg = useMemo(() => calculateGlobalAverage(releves), [releves]);

  const stores = useMemo(
    () => groupRelevesByStore(filteredReleves),
    [filteredReleves]
  );

  const selectedStore: MagasinResume | null = useMemo(
    () => stores.find((s) => s.key === selectedStoreKey) ?? null,
    [stores, selectedStoreKey]
  );

  const initialCenter: [number, number] = useMemo(() => {
    if (userPosition) {
      return [userPosition.latitude, userPosition.longitude];
    }
    if (stores.length > 0) {
      return [stores[0].latitude, stores[0].longitude];
    }
    return [
      DEFAULT_FALLBACK_POSITION.latitude,
      DEFAULT_FALLBACK_POSITION.longitude,
    ];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRecenter = () => {
    if (userPosition) {
      setFlyTarget({
        coords: [userPosition.latitude, userPosition.longitude],
        zoom: 15,
        seq: Date.now(),
      });
    } else {
      onRequestLocation();
    }
  };

  useEffect(() => {
    if (userPosition) {
      setFlyTarget({
        coords: [userPosition.latitude, userPosition.longitude],
        zoom: 14,
        seq: Date.now(),
      });
    }
  }, [userPosition]);

  const handleSelectStore = (store: MagasinResume) => {
    setSelectedStoreKey(store.key);
    setFlyTarget({
      coords: [store.latitude, store.longitude],
      zoom: 15,
      seq: Date.now(),
    });
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden md:h-[calc(100dvh-68px)]">
      {/* Panneau latéral desktop : liste des magasins et filtres */}
      <aside className="hidden w-96 shrink-0 flex-col border-r border-[#ECDCC9] bg-[#FFF9F0] dark:border-[#3A271E] dark:bg-[#1E1410] lg:flex">
        <div className="border-b border-[#ECDCC9] px-5 py-4 dark:border-[#3A271E]">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="font-display text-xl font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
              Carte des prix
            </h1>
            <span className="text-xs font-medium text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
              {stores.length} magasin{stores.length > 1 ? 's' : ''}
            </span>
          </div>
          {globalAvg > 0 ? (
            <p className="mt-1 text-xs text-[#6B4E3F] tabular-nums dark:text-[#C8AE9E]">
              Moyenne globale :{' '}
              <strong className="font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                {formatPrix(globalAvg)}
              </strong>{' '}
              · Vert &lt; moyenne · Rouge &gt; moyenne
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#6B4E3F] dark:text-[#C8AE9E]">
              Aucune découverte pour le moment — ajoutez le premier relevé !
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#F0E3D3] dark:divide-[#32211A]">
          {stores.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-[#5A3E32] dark:text-[#DEC9BC]">
                {releves.length === 0
                  ? 'La carte est prête pour vos premières découvertes de Pim’s.'
                  : 'Aucun magasin ne correspond à ce filtre.'}
              </p>
              <button
                type="button"
                onClick={() => onAddPrice()}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#D94E04] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B84102]"
              >
                <Plus className="h-4 w-4" />
                Ajouter le premier prix
              </button>
            </div>
          ) : (
            stores.map((store) => {
              const isSelected = store.key === selectedStoreKey;
              const priceColor =
                store.priceLevel === 'low'
                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                  : store.priceLevel === 'high'
                  ? 'text-[#B91C1C] dark:text-[#F87171]'
                  : 'text-[#C25E00] dark:text-[#FDBA74]';

              return (
                <button
                  key={store.key}
                  type="button"
                  onClick={() => handleSelectStore(store)}
                  className={`w-full px-5 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#FFF0DF] dark:bg-[#311F17]'
                      : 'hover:bg-[#FAF1E4] dark:hover:bg-[#261913]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                        {store.nomMagasin}
                      </p>
                      <p className="mt-0.5 text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                        {store.enseigne} · {store.nombreReleves} relevé
                        {store.nombreReleves > 1 ? 's' : ''} ·{' '}
                        {getPriceLevelLabel(store.priceLevel)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`text-base font-bold tabular-nums ${priceColor}`}
                      >
                        {formatPrix(store.prixMin)}
                      </p>
                      <p className="text-[11px] text-[#8B6B5B] dark:text-[#B89D8D]">
                        min.
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Zone carte plein écran */}
      <div className="relative flex-1">
        <MapContainer
          center={initialCenter}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
            url={TILE_URL}
          />

          <MapController
            center={flyTarget?.coords ?? null}
            zoom={flyTarget?.zoom}
          />

          {userPosition && (
            <Marker
              position={[userPosition.latitude, userPosition.longitude]}
              icon={userLocationIcon}
              zIndexOffset={500}
            />
          )}

          {stores.map((store) => (
            <Marker
              key={store.key}
              position={[store.latitude, store.longitude]}
              icon={createPriceMarkerIcon(
                store.prixMin,
                store.priceLevel,
                store.key === selectedStoreKey
              )}
              eventHandlers={{
                click: () => setSelectedStoreKey(store.key),
              }}
            />
          ))}
        </MapContainer>

        {/* Voile discret en haut pour garder l'heure/batterie iOS lisible sous l'encoche / Dynamic Island transparente */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[350] h-[calc(env(safe-area-inset-top)+1.5rem)] bg-gradient-to-b from-black/30 via-black/10 to-transparent md:hidden"
        />

        {/* Barre supérieure flottante : filtre par parfum */}
        <div className="pointer-events-none absolute top-[max(0.75rem,calc(env(safe-area-inset-top)+0.375rem))] right-0 left-3 z-[400] flex flex-col gap-2 sm:right-3">
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pr-4 pb-1">
            <button
              type="button"
              onClick={() => setSelectedParfum('ALL')}
              className={`min-h-[40px] shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors whitespace-nowrap ${
                selectedParfum === 'ALL'
                  ? 'bg-[#4A2518] text-[#FFF9F0] dark:bg-[#E85D04] dark:text-white'
                  : 'bg-white/95 text-[#3D241B] hover:bg-[#FFF2E2] dark:bg-[#2A1B14]/95 dark:text-[#FAF0E6] dark:hover:bg-[#3A261D]'
              }`}
            >
              Tous les parfums
            </button>
            {parfums.map((parfum) => {
              const active = selectedParfum === parfum;
              return (
                <button
                  key={parfum}
                  type="button"
                  onClick={() => setSelectedParfum(parfum)}
                  className={`min-h-[40px] shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D94E04] text-white'
                      : 'bg-white/95 text-[#3D241B] hover:bg-[#FFF2E2] dark:bg-[#2A1B14]/95 dark:text-[#FAF0E6] dark:hover:bg-[#3A261D]'
                  }`}
                >
                  {parfum.replace(/^Pim's\s+/i, '')}
                </button>
              );
            })}
          </div>

          {geoError && (
            <div className="pointer-events-auto mr-3 max-w-md rounded-2xl bg-white/95 px-3.5 py-2 text-xs text-[#7A3510] shadow-md backdrop-blur-xs dark:bg-[#2A1B14]/95 dark:text-[#FDBA74]">
              {geoError}
            </div>
          )}
        </div>

        {/* Légende discrète des couleurs de prix (bas gauche) */}
        <div className="pointer-events-none absolute bottom-8 left-3 z-[400] hidden items-center gap-3 rounded-2xl bg-white/95 px-3.5 py-2 text-xs font-medium text-[#3D241B] shadow-md backdrop-blur-xs sm:flex dark:bg-[#2A1B14]/95 dark:text-[#FAF0E6]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
            Prix bas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D96B00]" />
            Moyen
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B91C1C]" />
            Cher
          </span>
          {globalAvg > 0 && (
            <span className="text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
              · Moy. {formatPrix(globalAvg)}
            </span>
          )}
        </div>

        {/* Bouton de géolocalisation en zone pouce */}
        <div className="absolute right-3.5 bottom-6 z-[400]">
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recentrer sur ma position GPS"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#2E1A14] shadow-lg transition-transform hover:bg-[#FFF4E4] active:scale-95 dark:bg-[#2A1B14] dark:text-[#FAF0E6] dark:hover:bg-[#3A261D]"
          >
            <Crosshair
              className={`h-5 w-5 ${geoLoading ? 'animate-spin text-[#D94E04]' : ''}`}
            />
          </button>
        </div>

        {/* Fiche détail d'un magasin sélectionné */}
        {selectedStore && (
          <div
            role="dialog"
            aria-label={`Fiche du magasin ${selectedStore.nomMagasin}`}
            className="absolute right-3 bottom-3 left-3 z-[500] max-h-[68%] overflow-hidden rounded-3xl border border-[#ECDCC9] bg-white shadow-2xl sm:right-auto sm:bottom-5 sm:left-5 sm:w-[400px] dark:border-[#442E24] dark:bg-[#241712]"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[#E5D4C0] sm:hidden dark:bg-[#4B3429]" />
            <div className="flex items-start justify-between gap-3 border-b border-[#F2E6D8] px-5 py-4 dark:border-[#3A271E]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Store className="h-4 w-4 shrink-0 text-[#D94E04]" />
                  <h2 className="truncate font-display text-lg font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                    {selectedStore.nomMagasin}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                  {selectedStore.enseigne} ·{' '}
                  {getPriceLevelLabel(selectedStore.priceLevel)} · Meilleur prix{' '}
                  <strong className="font-semibold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
                    {formatPrix(selectedStore.prixMin)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStoreKey(null)}
                aria-label="Fermer la fiche magasin"
                className="flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl text-[#7A5B4B] hover:bg-[#F7ECE0] dark:text-[#C8AE9E] dark:hover:bg-[#3A261D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-[#F5EBDF] px-5 dark:divide-[#36241C]">
              {selectedStore.releves.map((rel) => {
                const accent = getParfumAccent(rel.parfum);
                return (
                  <div
                    key={rel.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: accent.dot }}
                          aria-hidden="true"
                        />
                        <p className="truncate text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                          {rel.parfum}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                        {rel.format} · {formatDateCourte(rel.date)}
                        {rel.note ? ` · ${rel.note}` : ''}
                      </p>
                      {(() => {
                        const author = resolveAuthorName(rel.clientId, devices);
                        if (!author.isNamed) return null;
                        return (
                          <p className="mt-0.5 text-xs font-medium text-[#D94E04] dark:text-[#FB923C]">
                            Découvert par {author.nom}
                          </p>
                        );
                      })()}
                    </div>
                    <span className="shrink-0 text-base font-bold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
                      {formatPrix(rel.prix)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#F2E6D8] bg-[#FFFBF5] px-5 py-3.5 dark:border-[#3A271E] dark:bg-[#1E1410]">
              <button
                type="button"
                onClick={() =>
                  onAddPrice({
                    nomMagasin: selectedStore.nomMagasin,
                    enseigne: selectedStore.enseigne,
                    latitude: selectedStore.latitude,
                    longitude: selectedStore.longitude,
                    source: 'map',
                  })
                }
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D94E04] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B84102]"
              >
                <MapPin className="h-4 w-4" />
                <span>Ajouter un prix dans ce magasin</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
