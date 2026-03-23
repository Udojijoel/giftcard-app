// TradeHistory.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Filter } from 'lucide-react';
import api from '../../services/api';
import TradeCard from '../../components/dashboard/TradeCard';
import Skeleton from '../../components/shared/Skeleton';

export default function TradeHistory() {
  const navigate = useNavigate();
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const load = async (p = 1, status = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: p, limit: 20 });
      if (status) params.append('status', status);
      const { data } = await api.get(`/trades?${params}`);
      const newTrades = data.data.trades;
      setTrades(p === 1 ? newTrades : (prev) => [...prev, ...newTrades]);
      setHasMore(newTrades.length === 20);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(1, statusFilter); }, [statusFilter]);

  const STATUSES = ['', 'PENDING', 'PROCESSING', 'APPROVED', 'REJECTED', 'PAID'];

  return (
    <div className="min-h-screen bg-app pb-24">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white flex-1">Trade History</h1>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 px-5 py-3 overflow-x-auto">
        {STATUSES.map((s) => (
          <button key={s || 'all'}
            onClick={() => setStatusFilter(s)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              statusFilter === s ? 'bg-brand text-black border-brand' : 'border-white/10 text-muted'
            }`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="px-5 space-y-3">
        {loading && trades.length === 0 ? (
          Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : trades.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted">No trades found</p>
          </div>
        ) : (
          <>
            {trades.map((t) => <TradeCard key={t.id} trade={t} />)}
            {hasMore && (
              <button onClick={() => { const next = page + 1; setPage(next); load(next, statusFilter); }}
                className="w-full py-3 text-brand text-sm font-medium">
                Load more
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
