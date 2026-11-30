import React from 'react';
import pimsLogoUrl from '../assets/pimsmap-logo.png';

interface BiscuitLogoProps {
  className?: string;
}

/**
 * Logo officiel Pim'sMap (épingle carte chocolat, génoise dorée et marmelade orange).
 */
export const BiscuitLogo: React.FC<BiscuitLogoProps> = ({
  className = 'w-9 h-9',
}) => {
  return (
    <img
      src={pimsLogoUrl}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      className={`${className} rounded-xl object-cover shadow-xs ring-1 ring-black/10 dark:ring-white/15`}
    />
  );
};
