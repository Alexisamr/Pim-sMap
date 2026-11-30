import React from 'react';
import appleTouchIconUrl from '../assets/apple-touch-icon.png?inline';

interface BiscuitLogoProps {
  className?: string;
}

/**
 * Logo officiel Pim'sMap — identique à l'icône d'écran d'accueil iPhone
 * et intégré en ligne dans le bundle pour un affichage instantané sans erreur réseau.
 */
export const BiscuitLogo: React.FC<BiscuitLogoProps> = ({
  className = 'w-9 h-9',
}) => {
  return (
    <img
      src={appleTouchIconUrl}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      className={`${className} rounded-xl object-cover shadow-xs ring-1 ring-black/10 dark:ring-white/15`}
    />
  );
};
