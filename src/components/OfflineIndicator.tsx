import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

/** Bandeau discret informatif lorsque le téléphone est hors ligne */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-14 left-1/2 z-[900] flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-[#4A2518] px-4 py-2 text-xs font-medium text-[#FFF9F0] shadow-lg dark:bg-[#E85D04] dark:text-white"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span className="whitespace-nowrap">
        Mode hors ligne — vos relevés restent enregistrés localement
      </span>
    </div>
  );
};
