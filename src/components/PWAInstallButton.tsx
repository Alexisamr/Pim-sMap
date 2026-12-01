import React, { useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

/**
 * Bouton d'installation PWA intégré (Android/Chrome via beforeinstallprompt
 * et guide dédié pour le système « Sur l'écran d'accueil » d'Apple iOS).
 * Se masque automatiquement lorsque l'app est lancée depuis l'écran d'accueil.
 */
export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, isIOSSafari, install } =
    usePWAInstall();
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
            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#ECDCC9] bg-[#FFF9F0] px-3 py-1.5 text-xs font-semibold text-[#4A2518] transition-colors hover:bg-[#FCEAD5] whitespace-nowrap shrink-0 dark:border-[#493227] dark:bg-[#2F1E17] dark:text-[#FAF0E6] dark:hover:bg-[#3D281F]'
            : 'inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#4A2518] px-5 py-3 text-sm font-semibold text-[#FFF9F0] transition-colors hover:bg-[#3A1B11] dark:bg-[#E85D04] dark:text-white dark:hover:bg-[#CF5003]'
        }
      >
        {isIOS ? (
          <PlusSquare className="h-4 w-4 shrink-0 text-[#D94E04] dark:text-[#FB923C]" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span>
          {isInstallable
            ? "Installer Pim'sMap"
            : isIOS
            ? variant === 'compact'
              ? "Écran d'accueil"
              : "Ajouter à l'écran d'accueil (iPhone / iPad)"
            : "Installer sur l'écran d'accueil"}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 p-4 pb-safe backdrop-blur-xs sm:items-center"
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
                Ajouter Pim'sMap sur iPhone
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
              <>
                {!isIOSSafari && (
                  <p className="mt-3 rounded-2xl bg-[#FFF3E6] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#8C3B0B] dark:bg-[#3A2114] dark:text-[#FDBA74]">
                    Pour créer l'icône d'application sans barre de navigation, ouvrez d'abord ce lien dans <strong>Safari</strong> (ou touchez Partager).
                  </p>
                )}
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
                      en bas de Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-semibold text-[#D94E04] dark:text-[#FB923C]">
                      2.
                    </span>
                    <span>
                      Faites défiler la liste et choisissez{' '}
                      <strong className="inline-flex items-center gap-1 font-semibold text-[#2E1A14] dark:text-white">
                        Sur l'écran d'accueil <PlusSquare className="h-3.5 w-3.5" />
                      </strong>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-semibold text-[#D94E04] dark:text-[#FB923C]">
                      3.
                    </span>
                    <span>
                      Touchez{' '}
                      <strong className="font-semibold text-[#2E1A14] dark:text-white">
                        Ajouter
                      </strong>{' '}
                      en haut à droite : Pim'sMap se lancera en plein écran comme une app native.
                    </span>
                  </li>
                </ol>
              </>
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
