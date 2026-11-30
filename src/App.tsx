import React, { Component, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Map as MapIcon,
  Plus,
  PlusCircle,
  Trophy,
  User,
} from 'lucide-react';
import type {
  AppTab,
  GeoPosition,
  NouveauReleve,
  Releve,
  SelectedStoreDraft,
} from './types';
import {
  addParfum,
  addReleve,
  deleteReleve,
  downloadRelevesCSV,
  getDeviceClientId,
  getParfums,
  getReleves,
  subscribeParfums,
  subscribeReleves,
  updateReleve,
} from './services/dataService';
import { requestUserLocation } from './services/geolocationService';
import { BiscuitLogo } from './components/BiscuitLogo';
import { MapView } from './components/Map';
import { PriceForm } from './components/PriceForm';
import { Catalog } from './components/Catalog';
import { Ranking } from './components/Ranking';
import { Profile } from './components/Profile';
import { OfflineIndicator } from './components/OfflineIndicator';

const DARK_MODE_STORAGE_KEY = 'pimsmap_theme_v1';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#FFF9F0] p-6 text-center text-[#2E1A14] dark:bg-[#1A110D] dark:text-[#FAF0E6]">
          <div className="max-w-sm rounded-3xl border border-[#ECDCC9] bg-white p-6 shadow-sm dark:border-[#3D2920] dark:bg-[#241712]">
            <h1 className="font-display text-xl font-bold">
              Oups, une erreur est survenue
            </h1>
            <p className="mt-2 text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
              Rechargez Pim'sMap pour reprendre votre exploration.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 min-h-[44px] w-full rounded-2xl bg-[#D94E04] px-4 py-2 text-sm font-semibold text-white"
            >
              Recharger
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PimMapContent() {
  const [activeTab, setActiveTab] = useState<AppTab>('map');
  const [releves, setReleves] = useState<Releve[]>(() => getReleves());
  const [parfums, setParfums] = useState<string[]>(() => getParfums());
  const [clientId] = useState<string>(() => getDeviceClientId());

  // Thème clair par défaut, mode sombre en option persistée
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'dark';
  });

  // Géolocalisation partagée entre Carte et Ajout
  const [userPosition, setUserPosition] = useState<GeoPosition | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);

  // Pré-remplissage contextuel lors de l'ouverture de l'écran Ajouter
  const [draftStore, setDraftStore] = useState<SelectedStoreDraft | null>(null);
  const [draftParfum, setDraftParfum] = useState<string | null>(null);
  const [formSessionKey, setFormSessionKey] = useState<number>(0);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem(DARK_MODE_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(DARK_MODE_STORAGE_KEY, 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  // Synchronisation temps réel Firestore entre tous les téléphones
  useEffect(() => {
    const unsubReleves = subscribeReleves((remoteReleves) => {
      setReleves(remoteReleves);
    });
    const unsubParfums = subscribeParfums((remoteParfums) => {
      setParfums(remoteParfums);
    });

    return () => {
      unsubReleves();
      unsubParfums();
    };
  }, []);

  const handleRequestLocation = async () => {
    setGeoLoading(true);
    setGeoError(null);
    const result = await requestUserLocation();
    setGeoLoading(false);
    if (result.position) {
      setUserPosition(result.position);
    } else if (result.errorMessage) {
      setGeoError(result.errorMessage);
    }
  };

  // Demande discrètement la localisation au démarrage pour centrer la carte si autorisé
  useEffect(() => {
    void (async () => {
      const result = await requestUserLocation(5500);
      if (result.position) {
        setUserPosition(result.position);
      }
    })();
  }, []);

  const openAddScreen = (opts?: {
    store?: SelectedStoreDraft;
    parfum?: string;
  }) => {
    setDraftStore(opts?.store ?? null);
    setDraftParfum(opts?.parfum ?? null);
    setFormSessionKey((k) => k + 1);
    setActiveTab('add');
  };

  const handleSaveReleve = async (nouveau: NouveauReleve) => {
    await addReleve({
      ...nouveau,
      clientId,
    });
  };

  const handleUpdateReleve = async (
    id: string,
    data: Partial<Omit<Releve, 'id'>>
  ) => {
    await updateReleve(id, data);
  };

  const handleDeleteReleve = async (id: string) => {
    await deleteReleve(id);
  };

  const handleAddParfum = async (name: string) => {
    const updated = await addParfum(name);
    setParfums(updated);
  };

  const desktopNavItems: { id: AppTab; label: string }[] = [
    { id: 'map', label: 'Carte' },
    { id: 'catalog', label: 'Catalogue' },
    { id: 'ranking', label: 'Classement' },
    { id: 'profile', label: 'Profil' },
  ];

  const mobileTabs: {
    id: AppTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'map', label: 'Carte', icon: MapIcon },
    { id: 'catalog', label: 'Catalogue', icon: BookOpen },
    { id: 'add', label: 'Ajouter', icon: PlusCircle },
    { id: 'ranking', label: 'Classement', icon: Trophy },
    { id: 'profile', label: 'Profil', icon: User },
  ];

  return (
    <div className="min-h-dvh bg-[#FFF9F0] text-[#2E1A14] transition-colors dark:bg-[#1A110D] dark:text-[#FAF0E6]">
      <OfflineIndicator />

      {/* Barre supérieure desktop (contrat 3 zones : Marque — Liens — Action principale) */}
      <header className="sticky top-0 z-40 hidden h-[68px] items-center justify-between gap-8 border-b border-[#ECDCC9] bg-white/95 px-6 backdrop-blur-md md:flex dark:border-[#3A271E] dark:bg-[#221510]/95">
        <button
          type="button"
          onClick={() => setActiveTab('map')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <BiscuitLogo className="h-9 w-9" />
          <span className="font-display text-xl font-bold tracking-tight text-[#2E1A14] dark:text-[#FAF0E6]">
            Pim's<span className="text-[#D94E04] dark:text-[#FB923C]">Map</span>
          </span>
        </button>

        <nav
          aria-label="Navigation principale"
          className="flex items-center gap-7 text-sm font-semibold"
        >
          {desktopNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#D94E04] dark:text-[#FB923C]'
                    : 'text-[#5A3E32] hover:text-[#2E1A14] dark:text-[#C8AE9E] dark:hover:text-[#FAF0E6]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute right-0 -bottom-0.5 left-0 h-0.5 rounded-full bg-[#D94E04] dark:bg-[#FB923C]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => openAddScreen()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#D94E04] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B84102] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter un prix</span>
          </button>
        </div>
      </header>

      {/* En-tête mobile léger et non-fixe */}
      {activeTab !== 'map' && (
        <div className="flex items-center justify-between border-b border-[#ECDCC9] bg-white px-4 py-3 md:hidden dark:border-[#3A271E] dark:bg-[#221510]">
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <BiscuitLogo className="h-7 w-7" />
            <span className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
              Pim's<span className="text-[#D94E04] dark:text-[#FB923C]">Map</span>
            </span>
          </button>
        </div>
      )}

      {/* Contenu principal avec transition d'entrée douce sans écran blanc */}
      <main>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0.85, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeTab === 'map' && (
            <MapView
              releves={releves}
              parfums={parfums}
              userPosition={userPosition}
              geoError={geoError}
              geoLoading={geoLoading}
              onRequestLocation={() => void handleRequestLocation()}
              onAddPrice={(store) => openAddScreen({ store })}
            />
          )}

          {activeTab === 'add' && (
            <PriceForm
              key={formSessionKey}
              releves={releves}
              parfums={parfums}
              initialStore={draftStore}
              initialParfum={draftParfum}
              userPosition={userPosition}
              onPositionResolved={setUserPosition}
              onSaveReleve={handleSaveReleve}
              onGoToMap={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'catalog' && (
            <Catalog
              parfums={parfums}
              releves={releves}
              onAddParfum={(name) => void handleAddParfum(name)}
              onAddPriceForParfum={(p) => openAddScreen({ parfum: p })}
            />
          )}

          {activeTab === 'ranking' && (
            <Ranking
              releves={releves}
              onAddPriceInStore={(store) => openAddScreen({ store })}
            />
          )}

          {activeTab === 'profile' && (
            <Profile
              releves={releves}
              parfums={parfums}
              clientId={clientId}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              onUpdateReleve={handleUpdateReleve}
              onDeleteReleve={handleDeleteReleve}
              onExportCSV={() => downloadRelevesCSV(releves)}
            />
          )}
        </motion.div>
      </main>

      {/* Barre d'onglets fixe en bas sur mobile (navigation à une main) */}
      <nav
        aria-label="Navigation mobile"
        className="fixed right-0 bottom-0 left-0 z-[700] border-t border-[#ECDCC9] bg-white/95 backdrop-blur-md pb-safe md:hidden dark:border-[#3A271E] dark:bg-[#221510]/95"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const isAddTab = tab.id === 'add';
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() =>
                  isAddTab ? openAddScreen() : setActiveTab(tab.id)
                }
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-[#D94E04] dark:text-[#FB923C]'
                    : 'text-[#7A5B4B] dark:text-[#C8AE9E]'
                }`}
              >
                <Icon
                  className={
                    isAddTab
                      ? 'h-6 w-6 stroke-[2.3]'
                      : 'h-[22px] w-[22px]'
                  }
                />
                <span className="text-[11px] font-semibold leading-none tracking-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <PimMapContent />
    </AppErrorBoundary>
  );
}
