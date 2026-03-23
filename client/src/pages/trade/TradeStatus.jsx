import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import TradeCard from '../../components/dashboard/TradeCard';
import Skeleton from '../../components/shared/Skeleton';

export default function TradeStatus() {
  const navigate = useNavigate();
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const { data } = await api.get('/trades/active');
      setTrades(data.data.trades);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-app pb-24">
      <div className="flex items-center justify-between px-5 pt-12 pb-4 bg-surface">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-base font-semibold text-white">Active Trades</h1>
        </div>
        <button onClick={() => load(true)} disabled={refreshing}
          className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <RefreshCw size={16} className={`text-muted ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="px-5 pt-5 space-y-3">
        {loading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : trades.length === 0 ? (
          <div className="text-center py-16">
            <RefreshCw size={32} className="text-muted mx-auto mb-3" />
            <p className="text-muted text-sm">No active trades</p>
            <button onClick={() => navigate('/sell')} className="text-brand text-sm mt-2">Start a trade →</button>
          </div>
        ) : (
          <>
            <p className="text-xs text-muted">Auto-refreshes every 30 seconds</p>
            {trades.map((t) => <TradeCard key={t.id} trade={t} />)}
          </>
        )}
      </div>
    </div>
  );
}
