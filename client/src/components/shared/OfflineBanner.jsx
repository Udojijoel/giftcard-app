import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      setTimeout(() => setShowReconnected(false), 3000);
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline && showReconnected) {
    return (
      <div className="bg-brand text-black text-xs font-semibold text-center py-2 px-4">
        Back online ✓
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div className="bg-red-500/90 text-white text-xs font-medium text-center py-2 px-4 flex items-center justify-center gap-2">
        <WifiOff size={12} /> No internet connection
      </div>
    );
  }

  return null;
}
