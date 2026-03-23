import { useState, useEffect } from 'react';

/**
 * usePWA — handles install prompt for Android (Chrome) and iOS (Safari)
 */
export const usePWA = () => {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    const ios = /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());
    const standalone = window.navigator.standalone === true
      || window.matchMedia('(display-mode: standalone)').matches;

    setIsIOS(ios);
    setIsInstalled(standalone);

    if (standalone) return;

    if (ios) {
      const dismissed = localStorage.getItem('pwa_ios_dismissed');
      if (!dismissed) setCanInstall(true);
      return;
    }

    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      setCanInstall(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setCanInstall(false);
      setInstallPrompt(null);
    });

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  /** Trigger native Android install prompt */
  const promptInstall = async () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setCanInstall(false);
    }
    setInstallPrompt(null);
  };

  const dismissInstall = () => {
    setCanInstall(false);
    setShowIOSModal(false);
    if (isIOS) localStorage.setItem('pwa_ios_dismissed', '1');
  };

  return {
    canInstall,
    isInstalled,
    isIOS,
    showIOSModal,
    setShowIOSModal,
    promptInstall,
    dismissInstall,
  };
};
