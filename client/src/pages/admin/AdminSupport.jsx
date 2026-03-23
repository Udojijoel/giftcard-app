import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

export default function AdminSupport() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get('/admin/support/tickets').then(({ data }) => setTickets(data.data.tickets))
      .finally(() => setLoading(false));
  }, []);

  const sendReply = async () => {
    if (!reply.trim()) return;
    setSending(true);
    try {
      await api.post(`/admin/support/tickets/${selected.id}/reply`, { message: reply });
      toast.success('Reply sent');
      setReply('');
      setTickets((prev) => prev.map((t) => t.id === selected.id ? { ...t, status: 'IN_PROGRESS' } : t));
    } catch { toast.error('Failed to send reply'); }
    finally { setSending(false); }
  };

  const STATUS_COLOR = {
    OPEN: 'text-yellow-400', IN_PROGRESS: 'text-blue-400',
    RESOLVED: 'text-green-400', CLOSED: 'text-muted',
  };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate('/admin')} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">Support Tickets</h1>
      </div>

      <div className="px-5 pt-5 space-y-3">
        {loading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : tickets.length === 0 ? (
          <div className="text-center py-16">
            <MessageCircle size={32} className="text-muted mx-auto mb-3" />
            <p className="text-muted text-sm">No support tickets</p>
          </div>
        ) : tickets.map((ticket) => (
          <div key={ticket.id} className="bg-surface border border-white/5 rounded-2xl overflow-hidden">
            <button onClick={() => setSelected(selected?.id === ticket.id ? null : ticket)}
              className="w-full p-4 flex items-center gap-3 text-left">
              <div className="flex-1">
                <p className="text-white text-sm font-medium">{ticket.subject}</p>
                <p className="text-muted text-xs mt-0.5">{ticket.user?.full_name || ticket.user?.phone}</p>
                {ticket.messages?.[0] && (
                  <p className="text-muted text-xs mt-0.5 truncate">{ticket.messages[0].message}</p>
                )}
              </div>
              <span className={`text-xs ${STATUS_COLOR[ticket.status]}`}>{ticket.status}</span>
            </button>

            {selected?.id === ticket.id && (
              <div className="border-t border-white/5 p-4 space-y-3">
                <div className="flex gap-3">
                  <input type="text" placeholder="Type your reply..."
                    value={reply} onChange={(e) => setReply(e.target.value)}
                    className="flex-1 bg-black/20 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:border-brand focus:outline-none"
                    onKeyPress={(e) => e.key === 'Enter' && sendReply()}
                  />
                  <button onClick={sendReply} disabled={sending || !reply.trim()}
                    className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center flex-shrink-0 disabled:opacity-40">
                    {sending ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      : <Send size={15} className="text-black" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
