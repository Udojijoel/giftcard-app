import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Bell, ChevronRight, TrendingUp, Clock, Gift, Users, Headphones } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import api from '../services/api';
import TradeCard from '../components/dashboard/TradeCard';
import RateTicker from '../components/dashboard/RateTicker';
import Skeleton from '../components/shared/Skeleton';

export default function Dashboard() {
  const { user } = useAuth();
  const { balance, loading: walletLoading, refreshBalance } = useWallet();
  const navigate = useNavigate();

  const [showBalance, setShowBalance] = useState(true);
  const [recentTrades, setRecentTrades] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [tradesLoading, setTradesLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [tradesRes, notifRes] = await Promise.all([
          api.get('/trades?limit=5'),
          api.get('/notifications?limit=1'),
        ]);
        setRecentTrades(tradesRes.data.data.trades);
        setUnreadCount(notifRes.data.data?.unread_count || 0);
      } catch {}
      finally { setTradesLoading(false); }
    };
    load();
    refreshBalance();
  }, []);

  const quickActions = [
    { label: 'Sell Card', icon: Gift, color: 'bg-green-500/10 text-green-400', path: '/sell' },
    { label: 'History', icon: Clock, color: 'bg-blue-500/10 text-blue-400', path: '/trades' },
    { label: 'Refer & Earn', icon: Users, color: 'bg-purple-500/10 text-purple-400', path: '/refer' },
    { label: 'Support', icon: Headphones, color: 'bg-orange-500/10 text-orange-400', path: '/support' },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-app pb-24">
      {/* Header */}
      <div className="px-5 pt-12 pb-6 bg-surface">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm text-muted">Good {getGreeting()},</p>
            <h1 className="text-xl font-semibold text-white mt-0.5">
              {user?.full_name?.split(' ')[0] || 'Trader'} 👋
            </h1>
          </div>
          <button
            onClick={() => navigate('/notifications')}
            className="relative w-10 h-10 rounded-full bg-white/5 flex items-center justify-center"
          >
            <Bell size={20} className="text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand rounded-full text-[10px] text-black font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Wallet Card */}
        <div className="bg-brand/10 border border-brand/20 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm text-muted">Wallet Balance</p>
            <button onClick={() => setShowBalance(!showBalance)} className="text-muted">
              {showBalance ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {walletLoading ? (
            <Skeleton className="h-9 w-40 mt-1" />
          ) : (
            <p className="text-3xl font-bold text-white">
              {showBalance ? `₦${parseFloat(balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}` : '₦ ••••••'}
            </p>
          )}
          <button
            onClick={() => navigate('/wallet')}
            className="mt-3 flex items-center gap-1 text-sm text-brand font-medium"
          >
            Manage Wallet <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-5 mt-6">
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map(({ label, icon: Icon, color, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className="flex flex-col items-center gap-2"
            >
              <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center`}>
                <Icon size={22} />
              </div>
              <span className="text-xs text-muted text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Rate Ticker */}
      <div className="mt-6">
        <div className="px-5 mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <TrendingUp size={15} className="text-brand" /> Live Rates
          </h2>
          <button onClick={() => navigate('/sell')} className="text-xs text-brand">
            Trade Now
          </button>
        </div>
        <RateTicker />
      </div>

      {/* Recent Trades */}
      <div className="px-5 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">Recent Trades</h2>
          <button onClick={() => navigate('/trades')} className="text-xs text-brand">
            View All
          </button>
        </div>

        {tradesLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        ) : recentTrades.length === 0 ? (
          <div className="text-center py-10">
            <Gift size={32} className="text-muted mx-auto mb-3" />
            <p className="text-muted text-sm">No trades yet.</p>
            <button
              onClick={() => navigate('/sell')}
              className="mt-3 text-brand text-sm font-medium"
            >
              Make your first trade →
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {recentTrades.map((trade) => (
              <TradeCard key={trade.id} trade={trade} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
};
