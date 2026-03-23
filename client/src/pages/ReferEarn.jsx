import { useState, useEffect } from 'react';
import { Copy, Share2, Users, Gift, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Skeleton from '../components/shared/Skeleton';

export default function ReferEarn() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/referrals/stats'),
      api.get('/referrals/history'),
    ]).then(([statsRes, histRes]) => {
      setStats(statsRes.data.data);
      setHistory(histRes.data.data.referrals);
    }).finally(() => setLoading(false));
  }, []);

  const copyCode = () => {
    navigator.clipboard.writeText(stats?.referral_code || '');
    toast.success('Referral code copied!');
  };

  const shareWhatsApp = () => {
    const msg = encodeURIComponent(
      `Join CardSwap and trade your gift cards for instant Naira! Use my referral link: ${stats?.referral_link}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-app pb-24">
      <div className="px-5 pt-12 pb-6 bg-surface">
        <h1 className="text-xl font-bold text-white mb-1">Refer & Earn</h1>
        <p className="text-muted text-sm">Earn ₦1,000 for every friend who trades</p>
      </div>

      <div className="px-5 pt-5 space-y-4">
        {/* How it works */}
        <div className="bg-brand/10 border border-brand/20 rounded-2xl p-4">
          <p className="text-brand font-semibold text-sm mb-3">How it works</p>
          <div className="space-y-2">
            {[
              'Share your unique referral link with friends',
              'Friend signs up and completes their first trade',
              'You instantly earn ₦1,000 in your wallet',
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-brand text-black text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <p className="text-white text-sm">{step}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface border border-white/5 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Users size={14} className="text-muted" />
                <span className="text-xs text-muted">Total Referrals</span>
              </div>
              <p className="text-2xl font-bold text-white">{stats?.total_referrals || 0}</p>
            </div>
            <div className="bg-surface border border-white/5 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <Gift size={14} className="text-muted" />
                <span className="text-xs text-muted">Total Earned</span>
              </div>
              <p className="text-2xl font-bold text-brand">
                ₦{parseFloat(stats?.total_earned || 0).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {/* Referral Code */}
        {stats && (
          <div className="bg-surface border border-white/5 rounded-2xl p-4">
            <p className="text-xs text-muted mb-3">Your Referral Code</p>
            <div className="flex items-center gap-3 bg-black/30 rounded-xl p-3 mb-3">
              <span className="flex-1 font-mono font-bold text-white text-lg tracking-widest">
                {stats.referral_code}
              </span>
              <button onClick={copyCode} className="text-brand flex items-center gap-1 text-sm font-medium">
                <Copy size={14} /> Copy
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={copyCode}
                className="py-3 rounded-xl border border-white/10 text-white text-sm font-medium flex items-center justify-center gap-2"
              >
                <Copy size={14} /> Copy Link
              </button>
              <button
                onClick={shareWhatsApp}
                className="py-3 rounded-xl bg-[#25D366] text-white text-sm font-medium flex items-center justify-center gap-2"
              >
                <Share2 size={14} /> WhatsApp
              </button>
            </div>
          </div>
        )}

        {/* Referral History */}
        <div>
          <h2 className="text-sm font-semibold text-white mb-3">Referral History</h2>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 bg-surface rounded-xl border border-white/5">
              <Users size={28} className="text-muted mx-auto mb-2" />
              <p className="text-muted text-sm">No referrals yet</p>
              <p className="text-muted text-xs mt-1">Share your link to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((ref) => (
                <div key={ref.id} className="bg-surface border border-white/5 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-white text-sm font-medium">
                      {ref.referred?.full_name || ref.referred?.phone}
                    </p>
                    <p className="text-muted text-xs mt-0.5">
                      {new Date(ref.created_at).toLocaleDateString('en-NG')}
                    </p>
                  </div>
                  <span className={`text-sm font-bold ${ref.is_paid ? 'text-brand' : 'text-muted'}`}>
                    {ref.is_paid ? `+₦${parseFloat(ref.bonus_amount).toLocaleString()}` : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
