import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

/**
 * Bouton d'installation PWA intégré (Android/Desktop via beforeinstallprompt
 * et guide d'installation dédié pour iOS Safari). Se masque si l'app est déjà installée.
 */
export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? 'inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D94E04] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B84102] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#4A2518] px-5 py-3 text-sm font-semibold text-[#FFF9F0] transition-colors hover:bg-[#3A1B11] dark:bg-[#E85D04] dark:text-white dark:hover:bg-[#CF5003]'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>
          {isInstallable
            ? "Installer Pim'sMap"
            : isIOS
            ? "Installer sur iPhone / iPad"
            : "Installer sur l'écran d'accueil"}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 p-4 backdrop-blur-xs sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl dark:bg-[#2A1B14]">
            <div className="flex items-start justify-between gap-4">
              <h3
                id="pwa-guide-title"
                className="font-display text-lg font-semibold text-[#2E1A14] dark:text-[#FAF0E6]"
              >
                Installer Pim'sMap
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fermer le guide d'installation"
                className="flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl text-[#7A5B4B] hover:bg-[#F5EADF] dark:text-[#D4B8A8] dark:hover:bg-[#3C271E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#5A3E32] dark:text-[#DEC9BC]">
                <li className="flex items-start gap-2.5">
                  <span className="font-semibold text-[#D94E04] dark:text-[#FB923C]">
                    1.
                  </span>
                  <span>
                    Touchez le bouton{' '}
                    <strong className="inline-flex items-center gap-1 font-semibold text-[#2E1A14] dark:text-white">
                      Partager <Share className="h-3.5 w-3.5" />
                    </strong>{' '}
                    dans la barre Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-semibold text-[#D94E04] dark:text-[#FB923C]">
                    2.
                  </span>
                  <span>
                    Faites défiler et choisissez{' '}
                    <strong className="font-semibold text-[#2E1A14] dark:text-white">
                      Sur l'écran d'accueil
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-semibold text-[#D94E04] dark:text-[#FB923C]">
                    3.
                  </span>
                  <span>
                    Validez avec{' '}
                    <strong className="font-semibold text-[#2E1A14] dark:text-white">
                      Ajouter
                    </strong>
                    .
                  </span>
                </li>
              </ol>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#5A3E32] dark:text-[#DEC9BC]">
                Ouvrez le menu de votre navigateur (icône <strong>⋮</strong> ou
                icône d'installation dans la barre d'adresse) puis sélectionnez{' '}
                <strong>Installer l'application</strong> ou{' '}
                <strong>Ajouter à l'écran d'accueil</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[46px] w-full rounded-2xl bg-[#D94E04] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B84102]"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
