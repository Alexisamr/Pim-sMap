import React from 'react';

interface BiscuitLogoProps {
  className?: string;
}

/**
 * Icône mascotte biscuit rond inspirée de l'univers Pim's :
 * génoise dorée, cœur marmelade orange et coque chocolat croquée.
 */
export const BiscuitLogo: React.FC<BiscuitLogoProps> = ({
  className = 'w-9 h-9',
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Génoise dorée */}
      <circle cx="32" cy="34" r="27" fill="#E6A14F" />
      <circle cx="32" cy="33" r="25.5" fill="#F4C178" />
      {/* Bordure marmelade orange */}
      <circle cx="32" cy="31" r="21" fill="#E85D04" />
      {/* Coque chocolat noir */}
      <circle cx="32" cy="30" r="19" fill="#4A2518" />
      {/* Reflet chocolat */}
      <path
        d="M19 22C23 16 33 14 41 17.5C43.5 18.7 45.5 20.5 47 23C43 20.4 37.5 19.2 32 19.5C26.5 19.8 22 21.2 19 22Z"
        fill="#6E3B28"
      />
      {/* Petite croque sur le haut droit */}
      <circle cx="46" cy="20" r="7" fill="#E85D04" />
      <circle cx="48.5" cy="17.5" r="5" fill="#FFF9F0" className="dark:fill-[#1A110D]" />
      {/* Visage mascotte */}
      <circle cx="26.5" cy="29.5" r="2.2" fill="#FFF9F0" />
      <circle cx="37.5" cy="29.5" r="2.2" fill="#FFF9F0" />
      <ellipse cx="22.5" cy="33" rx="2.3" ry="1.3" fill="#C81D4E" fillOpacity="0.8" />
      <ellipse cx="41.5" cy="33" rx="2.3" ry="1.3" fill="#C81D4E" fillOpacity="0.8" />
      <path
        d="M27.5 34.5C29.5 37.2 34.5 37.2 36.5 34.5"
        stroke="#FFF9F0"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
};
