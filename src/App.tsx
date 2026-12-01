import React, { Component, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Map as MapIcon,
  Plus,
  Trophy,
  User,
} from 'lucide-react';
import type {
  AppTab,
  DeviceProfile,
  GeoPosition,
  NouveauReleve,
  Releve,
  SelectedStoreDraft,
} from './types';
import {
  addReleve,
  deleteReleve,
  ensureDeviceRegistered,
  getDeviceClientId,
  getDevices,
  getReleves,
  refreshDevicesFromServer,
  refreshRelevesFromServer,
  subscribeDevices,
  subscribeReleves,
  updateReleve,
} from './services/dataService';
import {
  flushPendingAppReload,
  initContinuousAppUpdates,
} from './utils/swUpdate';
import { DEFAULT_PARFUMS } from './utils/pricing';
import { requestUserLocation } from './services/geolocationService';
import { BiscuitLogo } from './components/BiscuitLogo';
import { MapView } from './components/Map';
import { PriceForm } from './components/PriceForm';
import { Catalog } from './components/Catalog';
import { Ranking } from './components/Ranking';
import { Profile } from './components/Profile';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { usePWAInstall } from './hooks/usePWAInstall';

const DARK_MODE_STORAGE_KEY = 'pimsmap_theme_v1';
const IOS_TIP_DISMISSED_KEY = 'pimsmap_ios_tip_dismissed_v1';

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
  const [devices, setDevices] = useState<DeviceProfile[]>(() => getDevices());
  const parfums = DEFAULT_PARFUMS;
  const [clientId] = useState<string>(() => getDeviceClientId());

  // Mode sombre chocolat activé par défaut (mode clair en option persistée)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(DARK_MODE_STORAGE_KEY) !== 'light';
  });

  // Géolocalisation partagée entre Carte et Ajout
  const [userPosition, setUserPosition] = useState<GeoPosition | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);

  // Pré-remplissage contextuel lors de l'ouverture de l'écran Ajouter
  const [draftStore, setDraftStore] = useState<SelectedStoreDraft | null>(null);
  const [draftParfum, setDraftParfum] = useState<string | null>(null);
  const [formSessionKey, setFormSessionKey] = useState<number>(0);
  const isEditingPriceRef = React.useRef<boolean>(false);

  const { isIOS, isInstalled } = usePWAInstall();
  const [iosTipDismissed, setIosTipDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(IOS_TIP_DISMISSED_KEY) === '1';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem(DARK_MODE_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(DARK_MODE_STORAGE_KEY, 'light');
    }

    // Synchronise la couleur de la barre d'état iOS / Safari avec le thème actif
    const targetColor = darkMode ? '#1A110D' : '#FFF9F0';
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        meta.content = targetColor;
      });
  }, [darkMode]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (activeTab !== 'add') {
      isEditingPriceRef.current = false;
      flushPendingAppReload();
    }
  }, [activeTab]);

  // Vérification continue des mises à jour de l'application (nouveaux parfums / versions Vercel)
  useEffect(() => {
    return initContinuousAppUpdates({
      isEditingBusy: () => isEditingPriceRef.current,
    });
  }, []);

  // Synchronisation temps réel Firestore (relevés + correspondances appareil -> nom)
  useEffect(() => {
    let active = true;
    void ensureDeviceRegistered(clientId);

    const unsubReleves = subscribeReleves((remoteReleves) => {
      if (active) {
        setReleves(remoteReleves);
      }
    });

    const unsubDevices = subscribeDevices((remoteDevices) => {
      if (active) {
        setDevices(remoteDevices);
      }
    });

    const syncFromServer = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void refreshRelevesFromServer().then((fresh) => {
        if (active && fresh) {
          setReleves(fresh);
        }
      });
      void refreshDevicesFromServer().then((freshDevices) => {
        if (active && freshDevices) {
          setDevices(freshDevices);
        }
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromServer();
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromServer();
      }
    }, 30_000);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pageshow', syncFromServer);
    window.addEventListener('focus', syncFromServer);
    window.addEventListener('online', syncFromServer);

    return () => {
      active = false;
      unsubReleves();
      unsubDevices();
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pageshow', syncFromServer);
      window.removeEventListener('focus', syncFromServer);
      window.removeEventListener('online', syncFromServer);
    };
  }, [clientId]);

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

    // Quand l'utilisateur rouvre l'app depuis l'écran d'accueil iPhone, rafraîchir si déjà autorisé
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        void navigator.permissions
          .query({ name: 'geolocation' })
          .then((status) => {
            if (status.state === 'granted') {
              void requestUserLocation(5500).then((res) => {
                if (res.position) setUserPosition(res.position);
              });
            }
          })
          .catch(() => {
            // Safari iOS ancien ne supporte pas toujours permissions.query
          });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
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
    isEditingPriceRef.current = false;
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
    { id: 'add', label: 'Ajouter', icon: Plus },
    { id: 'ranking', label: 'Classement', icon: Trophy },
    { id: 'profile', label: 'Profil', icon: User },
  ];

  return (
    <div
      className={`bg-[#FFF9F0] text-[#2E1A14] transition-colors dark:bg-[#1A110D] dark:text-[#FAF0E6] ${
        activeTab === 'map'
          ? 'flex h-dvh flex-col overflow-hidden pb-[calc(68px+max(0.5rem,env(safe-area-inset-bottom)))] md:block md:h-auto md:min-h-dvh md:overflow-visible md:pb-0'
          : 'min-h-dvh before:pointer-events-none before:fixed before:inset-x-0 before:top-0 before:z-50 before:h-[env(safe-area-inset-top)] before:bg-[#2E1A14]/75 dark:before:hidden md:before:hidden'
      }`}
    >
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

      {/* En-tête mobile léger avec zone de sécurité iOS et bouton d'ajout sur l'écran d'accueil */}
      {activeTab !== 'map' && (
        <div className="flex items-center justify-between gap-2 border-b border-[#ECDCC9] bg-white px-4 pb-3 pt-safe md:hidden dark:border-[#3A271E] dark:bg-[#221510]">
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

          <PWAInstallButton variant="compact" />
        </div>
      )}

      {/* Bandeau discret sur iPhone/iPad Safari (masqué une fois ajouté sur l'écran d'accueil) */}
      {activeTab === 'map' && isIOS && !isInstalled && !iosTipDismissed && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#ECDCC9] bg-[#FFF4E4] px-3.5 py-2 pt-safe text-xs md:hidden dark:border-[#3A271E] dark:bg-[#261812]">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
              Ajouter Pim'sMap sur iPhone
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              aria-label="Masquer le conseil écran d'accueil"
              onClick={() => {
                setIosTipDismissed(true);
                window.localStorage.setItem(IOS_TIP_DISMISSED_KEY, '1');
              }}
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#7A5B4B] hover:bg-[#FCEAD5] dark:text-[#C8AE9E]"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Contenu principal avec transition d'entrée douce sans écran blanc */}
      <main className={activeTab === 'map' ? 'flex-1 min-h-0' : ''}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0.85, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className={activeTab === 'map' ? 'h-full' : ''}
        >
          {activeTab === 'map' && (
            <MapView
              releves={releves}
              parfums={parfums}
              devices={devices}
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
              onDirtyChange={(dirty) => {
                isEditingPriceRef.current = dirty;
              }}
            />
          )}

          {activeTab === 'catalog' && (
            <Catalog
              parfums={parfums}
              releves={releves}
              onAddPriceForParfum={(p) => openAddScreen({ parfum: p })}
            />
          )}

          {activeTab === 'ranking' && (
            <Ranking
              releves={releves}
              devices={devices}
              currentClientId={clientId}
              onAddPriceInStore={(store) => openAddScreen({ store })}
            />
          )}

          {activeTab === 'profile' && (
            <Profile
              releves={releves}
              parfums={parfums}
              devices={devices}
              clientId={clientId}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              onUpdateReleve={handleUpdateReleve}
              onDeleteReleve={handleDeleteReleve}
            />
          )}
        </motion.div>
      </main>

      {/* Barre d'onglets fixe en bas sur mobile (navigation à une main) */}
      <nav
        aria-label="Navigation mobile"
        className="fixed right-0 bottom-0 left-0 z-[700] border-t border-[#ECDCC9] bg-white/95 backdrop-blur-md pb-safe md:hidden dark:border-[#3A271E] dark:bg-[#221510]/95"
      >
        <div className="grid h-[68px] grid-cols-[1fr_1fr_auto_1fr_1fr] items-center px-1">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const isAddTab = tab.id === 'add';

            if (isAddTab) {
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => openAddScreen()}
                  className={`mx-1 flex min-h-[50px] min-w-[78px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-3 py-1.5 transition-all active:scale-95 ${
                    active
                      ? 'border-[#D94E04] bg-[#D94E04] text-white shadow-sm dark:border-[#FB923C] dark:bg-[#E85D04]'
                      : 'border-[#D94E04] bg-[#FFF8F0] text-[#D94E04] hover:bg-[#FFF0DF] dark:border-[#FB923C] dark:bg-[#2B1911] dark:text-[#FB923C]'
                  }`}
                >
                  <Icon className="h-5 w-5 stroke-[2.6]" />
                  <span className="text-[11px] font-bold leading-none tracking-tight whitespace-nowrap">
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-[#D94E04] dark:text-[#FB923C]'
                    : 'text-[#7A5B4B] dark:text-[#C8AE9E]'
                }`}
              >
                <Icon className="h-[22px] w-[22px]" />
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
