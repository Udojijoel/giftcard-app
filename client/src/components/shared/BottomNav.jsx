import { useNavigate, useLocation } from 'react-router-dom';
import { Home, RefreshCw, Wallet, User } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home', icon: Home, path: '/' },
  { label: 'Trade', icon: RefreshCw, path: '/sell' },
  { label: 'Wallet', icon: Wallet, path: '/wallet' },
  { label: 'Profile', icon: User, path: '/profile' },
];

export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isActive = (path) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-surface border-t border-white/10 z-50">
      <div className="grid grid-cols-4 h-16">
        {NAV_ITEMS.map(({ label, icon: Icon, path }) => {
          const active = isActive(path);
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-brand' : 'text-muted'
              }`}
            >
              {path === '/sell' ? (
                <div className="w-11 h-11 rounded-2xl bg-brand flex items-center justify-center -mt-4 shadow-lg shadow-brand/30">
                  <Icon size={20} className="text-black" />
                </div>
              ) : (
                <Icon size={20} strokeWidth={active ? 2.5 : 1.5} />
              )}
              {path !== '/sell' && (
                <span className="text-[10px] font-medium">{label}</span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
