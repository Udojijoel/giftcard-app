import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, TrendingUp, Clock, DollarSign, ChevronRight, LogOut } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Skeleton from '../../components/shared/Skeleton';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [pendingTrades, setPendingTrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/admin/dashboard/stats'),
      api.get('/admin/trades/pending'),
    ]).then(([statsRes, tradesRes]) => {
      setStats(statsRes.data.data);
      setPendingTrades(tradesRes.data.data.trades.slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  const STAT_CARDS = stats ? [
    { label: "Trades Today",    value: stats.trades_today,                          icon: TrendingUp, color: 'text-blue-400' },
    { label: "Volume Today",    value: `₦${(stats.volume_today/1000).toFixed(0)}K`, icon: DollarSign, color: 'text-brand' },
    { label: "Pending",         value: stats.pending_count,                         icon: Clock,      color: 'text-yellow-400' },
    { label: "Total Users",     value: stats.total_users,                           icon: Users,      color: 'text-purple-400' },
  ] : [];

  const NAV = [
    { label: 'Pending Trades', path: '/admin/trades', badge: stats?.pending_count },
    { label: 'All Users',      path: '/admin/users' },
    { label: 'Manage Rates',   path: '/admin/rates' },
    { label: 'Support Tickets',path: '/admin/support' },
  ];

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center justify-between px-5 pt-12 pb-4 bg-surface">
        <div>
          <p className="text-xs text-muted">Admin Panel</p>
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
        </div>
        <button onClick={async () => { await logout(); navigate('/login'); }}
          className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <LogOut size={16} className="text-muted" />
        </button>
      </div>

      <div className="px-5 pt-5 space-y-5">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {loading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />) :
            STAT_CARDS.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-surface border border-white/5 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Icon size={14} className={color} />
                  <span className="text-xs text-muted">{label}</span>
                </div>
                <p className="text-2xl font-bold text-white">{value}</p>
              </div>
            ))
          }
        </div>

        {/* Quick Nav */}
        <div className="bg-surface rounded-2xl border border-white/5 divide-y divide-white/5">
          {NAV.map(({ label, path, badge }) => (
            <button key={path} onClick={() => navigate(path)}
              className="w-full flex items-center justify-between px-4 py-4">
              <span className="text-white text-sm font-medium">{label}</span>
              <div className="flex items-center gap-2">
                {badge > 0 && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{badge}</span>
                )}
                <ChevronRight size={14} className="text-muted" />
              </div>
            </button>
          ))}
        </div>

        {/* Recent Pending */}
        {pendingTrades.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-semibold text-white">Needs Attention</h2>
              <button onClick={() => navigate('/admin/trades')} className="text-xs text-brand">View All</button>
            </div>
            <div className="space-y-2">
              {pendingTrades.map((trade) => (
                <button key={trade.id} onClick={() => navigate('/admin/trades')}
                  className="w-full bg-surface border border-yellow-500/20 rounded-xl p-4 flex items-center justify-between text-left">
                  <div>
                    <p className="text-white text-sm font-medium">{trade.card_brand?.name} ${parseFloat(trade.denomination).toFixed(0)}</p>
                    <p className="text-muted text-xs">{trade.user?.full_name || trade.user?.phone} · {trade.card_type}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-brand text-sm font-bold">₦{parseFloat(trade.naira_amount).toLocaleString()}</p>
                    <p className="text-yellow-400 text-xs mt-0.5">{trade.status}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
