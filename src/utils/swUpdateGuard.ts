export interface AutoReloadCheckParams {
  nowMs: number;
  lastReloadMs: number | null;
  hasPendingFormEdit: boolean;
  hadController: boolean;
  cooldownMs?: number;
}

export const DEFAULT_RELOAD_COOLDOWN_MS = 15_000;

/**
 * Détermine de façon déterministe si le Service Worker mis à jour
 * peut recharger l'application sans boucle ni perte de saisie.
 */
export function shouldTriggerAutoReload({
  nowMs,
  lastReloadMs,
  hasPendingFormEdit,
  hadController,
  cooldownMs = DEFAULT_RELOAD_COOLDOWN_MS,
}: AutoReloadCheckParams): boolean {
  if (!hadController) return false;
  if (hasPendingFormEdit) return false;
  if (lastReloadMs !== null && Number.isFinite(lastReloadMs)) {
    if (nowMs - lastReloadMs < cooldownMs) {
      return false;
    }
  }
  return true;
}
