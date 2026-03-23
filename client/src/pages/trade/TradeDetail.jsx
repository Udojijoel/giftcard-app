import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle, XCircle, Banknote, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

const STATUS_STEPS = ['PENDING', 'PROCESSING', 'APPROVED', 'PAID'];

const STATUS_ICONS = {
  PENDING:    { icon: Clock,        color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  PROCESSING: { icon: AlertCircle,  color: 'text-blue-400',   bg: 'bg-blue-400/10' },
  APPROVED:   { icon: CheckCircle,  color: 'text-green-400',  bg: 'bg-green-400/10' },
  REJECTED:   { icon: XCircle,      color: 'text-red-400',    bg: 'bg-red-400/10' },
  PAID:       { icon: Banknote,     color: 'text-brand',      bg: 'bg-brand/10' },
};

export default function TradeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trade, setTrade] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/trades/${id}`)
      .then(({ data }) => setTrade(data.data.trade))
      .catch(() => navigate('/trades'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-app px-5 pt-12">
        <Skeleton className="h-8 w-32 mb-6" />
        <Skeleton className="h-40 rounded-2xl mb-4" />
        <Skeleton className="h-24 rounded-2xl mb-4" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  if (!trade) return null;

  const cfg = STATUS_ICONS[trade.status] || STATUS_ICONS.PENDING;
  const Icon = cfg.icon;
  const stepIndex = STATUS_STEPS.indexOf(trade.status);

  return (
    <div className="min-h-screen bg-app pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="text-xs text-muted">Trade ID</p>
          <h1 className="text-sm font-mono font-bold text-white">
            #{trade.id.slice(0, 8).toUpperCase()}
          </h1>
        </div>
      </div>

      <div className="px-5 pt-5 space-y-4">
        {/* Status Card */}
        <div className={`rounded-2xl p-5 ${cfg.bg} border border-white/5`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 rounded-full ${cfg.bg} flex items-center justify-center`}>
              <Icon size={20} className={cfg.color} />
            </div>
            <div>
              <p className={`font-semibold ${cfg.color}`}>{trade.status}</p>
              <p className="text-xs text-muted">{new Date(trade.created_at).toLocaleString('en-NG')}</p>
            </div>
          </div>

          {trade.status !== 'REJECTED' && (
            <div className="flex items-center gap-1 mt-3">
              {STATUS_STEPS.map((step, i) => (
                <div key={step} className="flex items-center flex-1">
                  <div className={`h-1.5 flex-1 rounded-full transition-all ${
                    i <= stepIndex ? 'bg-brand' : 'bg-white/10'
                  }`} />
                  {i < STATUS_STEPS.length - 1 && <div className="w-1" />}
                </div>
              ))}
            </div>
          )}

          {trade.admin_note && (
            <div className="mt-3 bg-black/20 rounded-xl p-3">
              <p className="text-xs text-muted mb-1">Admin Note</p>
              <p className="text-sm text-white">{trade.admin_note}</p>
            </div>
          )}
        </div>

        {/* Trade Details */}
        <div className="bg-surface rounded-2xl border border-white/5 divide-y divide-white/5">
          <div className="px-4 py-3 flex justify-between">
            <span className="text-muted text-sm">Card Brand</span>
            <span className="text-white text-sm font-medium">{trade.card_brand?.name}</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-muted text-sm">Card Type</span>
            <span className="text-white text-sm font-medium">{trade.card_type}</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-muted text-sm">Denomination</span>
            <span className="text-white text-sm font-medium">${parseFloat(trade.denomination).toFixed(0)}</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-muted text-sm">Quantity</span>
            <span className="text-white text-sm font-medium">{trade.quantity}</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-muted text-sm">Rate Used</span>
            <span className="text-white text-sm font-medium">₦{parseFloat(trade.rate_used).toLocaleString()}/$</span>
          </div>
          <div className="px-4 py-4 flex justify-between">
            <span className="text-muted text-sm">You Receive</span>
            <span className="text-brand text-lg font-bold">
              ₦{parseFloat(trade.naira_amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card Image */}
        {trade.card_image_url && (
          <div className="bg-surface rounded-2xl border border-white/5 p-4">
            <p className="text-xs text-muted mb-3">Uploaded Card Image</p>
            <img
              src={trade.card_image_url}
              alt="Gift card"
              className="w-full rounded-xl object-cover max-h-48"
            />
          </div>
        )}

        {/* eCode */}
        {trade.ecode && (
          <div className="bg-surface rounded-2xl border border-white/5 p-4">
            <p className="text-xs text-muted mb-2">eCode Submitted</p>
            <p className="font-mono text-sm text-white bg-black/30 rounded-lg p-3 break-all">
              {trade.ecode}
            </p>
          </div>
        )}

        {/* Payout info */}
        {trade.payout && (
          <div className="bg-brand/5 border border-brand/20 rounded-2xl p-4">
            <p className="text-xs text-muted mb-2">Payout Details</p>
            <div className="flex justify-between items-center">
              <span className="text-sm text-white">Amount Paid</span>
              <span className="text-brand font-bold">₦{parseFloat(trade.payout.amount).toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm text-muted">Status</span>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                trade.payout.status === 'COMPLETED' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
              }`}>
                {trade.payout.status}
              </span>
            </div>
          </div>
        )}

        {/* Support CTA */}
        <button
          onClick={() => navigate('/support/new', { state: { trade_id: trade.id } })}
          className="w-full py-3.5 rounded-2xl border border-white/10 text-muted text-sm font-medium"
        >
          Have an issue with this trade? Contact Support
        </button>
      </div>
    </div>
  );
}
