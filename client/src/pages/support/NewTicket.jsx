// NewTicket.jsx
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function NewTicket() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tradeId, setTradeId] = useState(state?.trade_id || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) { toast.error('Subject and message are required'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/support/tickets', {
        subject, message, trade_id: tradeId || undefined,
      });
      toast.success('Ticket created. We\'ll respond within 2 hours.');
      navigate(`/support/${data.data.ticket.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ticket');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">New Support Ticket</h1>
      </div>

      <form onSubmit={handleSubmit} className="px-5 pt-5 space-y-4">
        {tradeId && (
          <div className="bg-surface rounded-xl border border-white/5 p-3 text-sm text-muted">
            Regarding trade: <span className="text-white font-mono">#{tradeId.slice(0, 8).toUpperCase()}</span>
          </div>
        )}
        <div>
          <label className="text-sm text-muted mb-1.5 block">Subject</label>
          <input type="text" placeholder="Briefly describe your issue" value={subject}
            onChange={(e) => setSubject(e.target.value)} required />
        </div>
        <div>
          <label className="text-sm text-muted mb-1.5 block">Message</label>
          <textarea
            rows={5} placeholder="Describe your issue in detail..."
            value={message} onChange={(e) => setMessage(e.target.value)} required
            className="w-full bg-surface border border-white/10 rounded-xl px-4 py-3 text-white placeholder-muted focus:border-brand focus:outline-none resize-none"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary flex items-center justify-center gap-2">
          {loading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : null}
          {loading ? 'Submitting...' : 'Submit Ticket'}
        </button>
      </form>
    </div>
  );
}
