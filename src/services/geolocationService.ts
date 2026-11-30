import type { GeoPosition } from '../types';

export type GeolocationErrorCode =
  | 'UNSUPPORTED'
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'UNKNOWN';

export interface GeolocationResult {
  position: GeoPosition | null;
  errorCode?: GeolocationErrorCode;
  errorMessage?: string;
}

/** Position par défaut (Paris centre) si la géolocalisation est indisponible */
export const DEFAULT_FALLBACK_POSITION: GeoPosition = {
  latitude: 48.8566,
  longitude: 2.3522,
};

function getCurrentPositionOnce(
  options: PositionOptions
): Promise<{ pos?: GeolocationPosition; err?: GeolocationPositionError }> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ pos }),
      (err) => resolve({ err }),
      options
    );
  });
}

function mapGeoError(err: GeolocationPositionError): GeolocationResult {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return {
        position: null,
        errorCode: 'PERMISSION_DENIED',
        errorMessage:
          'Accès à la localisation refusé. Autorisez le GPS dans votre navigateur ou saisissez votre magasin manuellement.',
      };
    case err.POSITION_UNAVAILABLE:
      return {
        position: null,
        errorCode: 'POSITION_UNAVAILABLE',
        errorMessage:
          'Position GPS indisponible pour le moment. Vérifiez que la localisation est activée ou passez en saisie manuelle.',
      };
    case err.TIMEOUT:
      return {
        position: null,
        errorCode: 'TIMEOUT',
        errorMessage:
          'La recherche GPS a pris trop de temps. Réessayez ou indiquez votre magasin manuellement.',
      };
    default:
      return {
        position: null,
        errorCode: 'UNKNOWN',
        errorMessage:
          'Impossible de récupérer votre position. Utilisez la saisie manuelle.',
      };
  }
}

/**
 * Demande la position de l'utilisateur via navigator.geolocation.
 * À l'intérieur d'un magasin en 4G, le signal satellite GPS échoue souvent :
 * on tente d'abord la haute précision (5,5 s), puis on bascule automatiquement
 * sur la localisation réseau/4G/Wi-Fi si besoin.
 */
export async function requestUserLocation(
  timeoutMs = 5500
): Promise<GeolocationResult> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return {
      position: null,
      errorCode: 'UNSUPPORTED',
      errorMessage:
        'Votre navigateur ne prend pas en charge la géolocalisation. Vous pouvez saisir le magasin manuellement.',
    };
  }

  // Étape 1 : GPS haute précision (idéal en extérieur ou près des baies vitrées)
  const highAcc = await getCurrentPositionOnce({
    enableHighAccuracy: true,
    timeout: timeoutMs,
    maximumAge: 45_000,
  });

  if (highAcc.pos) {
    return {
      position: {
        latitude: highAcc.pos.coords.latitude,
        longitude: highAcc.pos.coords.longitude,
        accuracy: highAcc.pos.coords.accuracy,
      },
    };
  }

  // Si l'utilisateur a refusé la permission, inutile de réessayer
  if (highAcc.err && highAcc.err.code === highAcc.err.PERMISSION_DENIED) {
    return mapGeoError(highAcc.err);
  }

  // Étape 2 : Repli réseau 4G / Wi-Fi (essentiel à l'intérieur d'un supermarché)
  const networkAcc = await getCurrentPositionOnce({
    enableHighAccuracy: false,
    timeout: 8000,
    maximumAge: 120_000,
  });

  if (networkAcc.pos) {
    return {
      position: {
        latitude: networkAcc.pos.coords.latitude,
        longitude: networkAcc.pos.coords.longitude,
        accuracy: networkAcc.pos.coords.accuracy,
      },
    };
  }

  if (networkAcc.err) {
    return mapGeoError(networkAcc.err);
  }

  return {
    position: null,
    errorCode: 'UNKNOWN',
    errorMessage:
      'Impossible de récupérer votre position. Utilisez la saisie manuelle.',
  };
}
