import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

export default function AdminTrades() {
  const navigate = useNavigate();
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [processing, setProcessing] = useState(null);

  const load = async () => {
    setLoading(true);
    api.get('/admin/trades/pending').then(({ data }) => setTrades(data.data.trades))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const approve = async (id) => {
    setProcessing(id);
    try {
      await api.patch(`/admin/trades/${id}/approve`);
      toast.success('Trade approved & wallet credited');
      setTrades((prev) => prev.filter((t) => t.id !== id));
      setSelected(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setProcessing(null); }
  };

  const reject = async (id) => {
    if (!rejectNote.trim()) { toast.error('Reason required'); return; }
    setProcessing(id);
    try {
      await api.patch(`/admin/trades/${id}/reject`, { admin_note: rejectNote });
      toast.success('Trade rejected');
      setTrades((prev) => prev.filter((t) => t.id !== id));
      setSelected(null);
      setRejectNote('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setProcessing(null); }
  };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate('/admin')} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-base font-semibold text-white">Pending Trades</h1>
          <p className="text-xs text-muted">{trades.length} awaiting review</p>
        </div>
      </div>

      <div className="px-5 pt-5 space-y-3">
        {loading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
        ) : trades.length === 0 ? (
          <div className="text-center py-16">
            <CheckCircle size={32} className="text-brand mx-auto mb-3" />
            <p className="text-white text-sm font-medium">All caught up!</p>
            <p className="text-muted text-xs mt-1">No pending trades</p>
          </div>
        ) : (
          trades.map((trade) => (
            <div key={trade.id} className="bg-surface border border-white/5 rounded-2xl overflow-hidden">
              <button onClick={() => setSelected(selected?.id === trade.id ? null : trade)}
                className="w-full p-4 flex items-center gap-3 text-left">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-white text-sm font-semibold">{trade.card_brand?.name} ${parseFloat(trade.denomination).toFixed(0)}</p>
                    <span className="text-xs bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded-full">{trade.card_type}</span>
                  </div>
                  <p className="text-muted text-xs">{trade.user?.full_name || trade.user?.phone} · {trade.user?.kyc_status}</p>
                  <p className="text-xs text-muted mt-0.5">{new Date(trade.created_at).toLocaleString('en-NG')}</p>
                </div>
                <div className="text-right">
                  <p className="text-brand font-bold">₦{parseFloat(trade.naira_amount).toLocaleString()}</p>
                  <p className="text-xs text-muted">Qty: {trade.quantity}</p>
                </div>
              </button>

              {selected?.id === trade.id && (
                <div className="border-t border-white/5 p-4 space-y-3">
                  {trade.card_image_url && (
                    <div>
                      <a href={trade.card_image_url} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 text-brand text-sm mb-2">
                        <ExternalLink size={14} /> View Card Image
                      </a>
                      <img src={trade.card_image_url} alt="Card" className="w-full max-h-48 object-cover rounded-xl" />
                    </div>
                  )}
                  {trade.ecode && (
                    <div className="bg-black/30 rounded-xl p-3">
                      <p className="text-xs text-muted mb-1">eCode</p>
                      <p className="font-mono text-sm text-white break-all">{trade.ecode}</p>
                    </div>
                  )}
                  <textarea
                    placeholder="Rejection reason (required to reject)"
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    rows={2}
                    className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-muted focus:border-red-500 focus:outline-none resize-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => reject(trade.id)}
                      disabled={processing === trade.id}
                      className="py-3 rounded-xl border border-red-500/30 text-red-400 text-sm font-semibold flex items-center justify-center gap-2">
                      <XCircle size={15} /> Reject
                    </button>
                    <button onClick={() => approve(trade.id)}
                      disabled={processing === trade.id}
                      className="py-3 rounded-xl bg-brand text-black text-sm font-bold flex items-center justify-center gap-2">
                      {processing === trade.id
                        ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                        : <><CheckCircle size={15} /> Approve</>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
