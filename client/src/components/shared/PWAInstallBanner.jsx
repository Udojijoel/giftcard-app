import { usePWA } from '../../hooks/usePWA';
import { X, Share, Plus } from 'lucide-react';

export default function PWAInstallBanner() {
  const { canInstall, isIOS, showIOSModal, setShowIOSModal, promptInstall, dismissInstall } = usePWA();

  if (!canInstall) return null;

  if (isIOS && showIOSModal) {
    return (
      <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center p-4">
        <div className="bg-[#1a1a1a] rounded-2xl p-6 w-full max-w-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold text-lg">Install CardSwap</h3>
            <button onClick={dismissInstall} className="text-muted">
              <X size={20} />
            </button>
          </div>
          <p className="text-muted text-sm mb-5 leading-relaxed">
            Install CardSwap on your iPhone for the best experience — fast, fullscreen, works offline.
          </p>
          <div className="space-y-4">
            <div className="flex items-center gap-4 bg-white/5 rounded-xl p-3">
              <div className="w-9 h-9 bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <Share size={18} className="text-blue-400" />
              </div>
              <div>
                <p className="text-white text-sm font-medium">Tap the Share button</p>
                <p className="text-muted text-xs">At the bottom of your Safari browser</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-white/5 rounded-xl p-3">
              <div className="w-9 h-9 bg-brand/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <Plus size={18} className="text-brand" />
              </div>
              <div>
                <p className="text-white text-sm font-medium">Tap "Add to Home Screen"</p>
                <p className="text-muted text-xs">Scroll down in the share menu</p>
              </div>
            </div>
          </div>
          <button
            onClick={dismissInstall}
            className="w-full mt-5 py-3 rounded-xl border border-white/20 text-muted text-sm"
          >
            Maybe Later
          </button>
        </div>
      </div>
    );
  }

  if (!isIOS) {
    return (
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-40">
        <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-4 flex items-center gap-3 shadow-xl">
          <img src="/icons/icon-72x72.png" alt="CardSwap" className="w-11 h-11 rounded-xl flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold">Install CardSwap</p>
            <p className="text-muted text-xs">Add to home screen for faster access</p>
          </div>
          <button
            onClick={promptInstall}
            className="bg-brand text-black text-xs font-bold px-3 py-2 rounded-lg flex-shrink-0"
          >
            Install
          </button>
          <button onClick={dismissInstall} className="text-muted flex-shrink-0">
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={promptInstall}
      className="fixed bottom-20 right-4 z-40 bg-brand text-black text-xs font-bold px-3 py-2 rounded-xl shadow-lg"
    >
      + Install App
    </button>
  );
}
