import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const STATUS_CONFIG = {
  PENDING:    { label: 'Pending',    cls: 'status-pending' },
  PROCESSING: { label: 'Processing', cls: 'status-processing' },
  APPROVED:   { label: 'Approved',   cls: 'status-approved' },
  REJECTED:   { label: 'Rejected',   cls: 'status-rejected' },
  PAID:       { label: 'Paid',       cls: 'status-paid' },
};

export default function TradeCard({ trade }) {
  const navigate = useNavigate();
  const cfg = STATUS_CONFIG[trade.status] || STATUS_CONFIG.PENDING;

  return (
    <button
      onClick={() => navigate(`/trades/${trade.id}`)}
      className="w-full bg-surface rounded-xl border border-white/5 p-4 flex items-center gap-3 active:scale-[0.98] transition-transform"
    >
      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0 overflow-hidden">
        {trade.card_brand?.logo_url ? (
          <img src={trade.card_brand.logo_url} alt="" className="w-7 h-7 object-contain" />
        ) : (
          <span className="text-xs font-bold text-muted">
            {trade.card_brand?.name?.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>

      <div className="flex-1 text-left min-w-0">
        <p className="text-white text-sm font-medium truncate">{trade.card_brand?.name}</p>
        <p className="text-muted text-xs mt-0.5">
          ${parseFloat(trade.denomination).toFixed(0)} · {trade.card_type}
        </p>
      </div>

      <div className="flex flex-col items-end gap-1">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.cls}`}>
          {cfg.label}
        </span>
        <span className="text-xs text-muted">
          ₦{parseFloat(trade.naira_amount).toLocaleString()}
        </span>
      </div>

      <ChevronRight size={14} className="text-muted flex-shrink-0" />
    </button>
  );
}
