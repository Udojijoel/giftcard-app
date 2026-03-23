// Support.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MessageCircle, ChevronRight } from 'lucide-react';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

export default function Support() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/support/tickets').then(({ data }) => setTickets(data.data.tickets))
      .finally(() => setLoading(false));
  }, []);

  const STATUS_COLOR = {
    OPEN: 'text-yellow-400', IN_PROGRESS: 'text-blue-400',
    RESOLVED: 'text-green-400', CLOSED: 'text-muted',
  };

  return (
    <div className="min-h-screen bg-app pb-24">
      <div className="flex items-center justify-between px-5 pt-12 pb-4 bg-surface">
        <h1 className="text-xl font-bold text-white">Support</h1>
        <button onClick={() => navigate('/support/new')}
          className="flex items-center gap-1.5 bg-brand text-black text-xs font-bold px-3 py-2 rounded-xl">
          <Plus size={14} /> New Ticket
        </button>
      </div>

      <div className="px-5 pt-5 space-y-3">
        {loading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : tickets.length === 0 ? (
          <div className="text-center py-16">
            <MessageCircle size={32} className="text-muted mx-auto mb-3" />
            <p className="text-muted text-sm">No support tickets yet</p>
            <button onClick={() => navigate('/support/new')} className="text-brand text-sm mt-2">
              Create your first ticket
            </button>
          </div>
        ) : (
          tickets.map((ticket) => (
            <button key={ticket.id} onClick={() => navigate(`/support/${ticket.id}`)}
              className="w-full bg-surface border border-white/5 rounded-xl p-4 flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
                <MessageCircle size={16} className="text-muted" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{ticket.subject}</p>
                <p className={`text-xs mt-0.5 ${STATUS_COLOR[ticket.status]}`}>{ticket.status.replace('_', ' ')}</p>
              </div>
              <ChevronRight size={14} className="text-muted" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}
