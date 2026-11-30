import { registerSW } from 'virtual:pwa-register';
import { shouldTriggerAutoReload } from './swUpdateGuard';

const RELOAD_COOLDOWN_KEY = 'pimsmap_sw_last_reload_v1';
const UPDATE_CHECK_INTERVAL_MS = 60_000;

function readLastReloadTimestamp(): number | null {
  try {
    const raw = window.sessionStorage.getItem(RELOAD_COOLDOWN_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeLastReloadTimestamp(ts: number): void {
  try {
    window.sessionStorage.setItem(RELOAD_COOLDOWN_KEY, String(ts));
  } catch {
    // Ignore storage restriction in private browsing
  }
}

let pendingReload = false;
let isBusyFn: () => boolean = () => false;

/** Déclenche un rechargement différé si une nouvelle version attendait la fin d'une saisie */
export function flushPendingAppReload(): void {
  if (typeof window === 'undefined' || !pendingReload) return;
  const nowMs = Date.now();
  if (
    shouldTriggerAutoReload({
      nowMs,
      lastReloadMs: readLastReloadTimestamp(),
      hasPendingFormEdit: isBusyFn(),
      hadController: true,
    })
  ) {
    pendingReload = false;
    writeLastReloadTimestamp(nowMs);
    window.location.reload();
  }
}

/**
 * Enregistre le Service Worker et vérifie en continu les mises à jour de l'app
 * (au retour sur l'écran d'accueil iOS, au retour réseau et périodiquement).
 */
export function initContinuousAppUpdates(options?: {
  isEditingBusy?: () => boolean;
}): () => void {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator)
  ) {
    return () => {};
  }

  isBusyFn = options?.isEditingBusy ?? (() => false);
  const hadController = Boolean(navigator.serviceWorker.controller);
  let activeRegistration: ServiceWorkerRegistration | undefined;
  let intervalId: number | undefined;
  let isChecking = false;

  const checkForAppUpdate = () => {
    if (!activeRegistration || isChecking) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    isChecking = true;
    void activeRegistration.update().finally(() => {
      isChecking = false;
    });
  };

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      activeRegistration = registration;
      checkForAppUpdate();

      intervalId = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          checkForAppUpdate();
        }
      }, UPDATE_CHECK_INTERVAL_MS);
    },
    onRegisterError() {
      // Échec silencieux si le navigateur bloque les Service Workers
    },
  });

  const handleControllerChange = () => {
    const nowMs = Date.now();
    if (
      shouldTriggerAutoReload({
        nowMs,
        lastReloadMs: readLastReloadTimestamp(),
        hasPendingFormEdit: isBusyFn(),
        hadController,
      })
    ) {
      pendingReload = false;
      writeLastReloadTimestamp(nowMs);
      window.location.reload();
    } else if (hadController && isBusyFn()) {
      pendingReload = true;
    }
  };

  const handleResume = () => {
    if (document.visibilityState === 'visible') {
      checkForAppUpdate();
    }
  };

  navigator.serviceWorker.addEventListener(
    'controllerchange',
    handleControllerChange
  );
  document.addEventListener('visibilitychange', handleResume);
  window.addEventListener('pageshow', checkForAppUpdate);
  window.addEventListener('focus', checkForAppUpdate);
  window.addEventListener('online', checkForAppUpdate);

  return () => {
    if (intervalId !== undefined) {
      window.clearInterval(intervalId);
    }
    navigator.serviceWorker.removeEventListener(
      'controllerchange',
      handleControllerChange
    );
    document.removeEventListener('visibilitychange', handleResume);
    window.removeEventListener('pageshow', checkForAppUpdate);
    window.removeEventListener('focus', checkForAppUpdate);
    window.removeEventListener('online', checkForAppUpdate);
  };
}
