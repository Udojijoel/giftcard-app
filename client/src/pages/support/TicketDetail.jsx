// TicketDetail.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Skeleton from '../../components/shared/Skeleton';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    api.get(`/support/tickets/${id}`)
      .then(({ data }) => setTicket(data.data.ticket))
      .catch(() => navigate('/support'))
      .finally(() => setLoading(false));

    const token = localStorage.getItem('accessToken');
    socketRef.current = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      auth: { token },
    });
    socketRef.current.emit('support:join', id);
    socketRef.current.on('support:message', (msg) => {
      setTicket((prev) => prev ? { ...prev, messages: [...prev.messages, msg] } : prev);
    });

    return () => {
      socketRef.current?.emit('support:leave', id);
      socketRef.current?.disconnect();
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket?.messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      await api.post(`/support/tickets/${id}/messages`, { message });
      setMessage('');
    } finally { setSending(false); }
  };

  if (loading) return <div className="min-h-screen bg-app px-5 pt-12"><Skeleton className="h-full" /></div>;

  return (
    <div className="flex flex-col min-h-screen bg-app">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface flex-shrink-0">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <p className="text-white text-sm font-semibold truncate">{ticket?.subject}</p>
          <p className="text-muted text-xs">{ticket?.status?.replace('_', ' ')}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {ticket?.messages?.map((msg) => {
          const isMe = msg.sender_id === user?.id;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                isMe ? 'bg-brand text-black rounded-br-sm' : 'bg-surface text-white rounded-bl-sm border border-white/5'
              }`}>
                {!isMe && (
                  <p className="text-xs font-bold mb-1 text-brand">
                    {msg.sender?.role === 'ADMIN' ? 'Support Team' : msg.sender?.full_name}
                  </p>
                )}
                <p>{msg.message}</p>
                <p className={`text-[10px] mt-1 ${isMe ? 'text-black/60' : 'text-muted'}`}>
                  {new Date(msg.created_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {ticket?.status !== 'CLOSED' && (
        <form onSubmit={sendMessage} className="px-4 py-3 bg-surface border-t border-white/5 flex gap-3 flex-shrink-0">
          <input
            type="text" placeholder="Type a message..." value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-white text-sm focus:border-brand focus:outline-none"
          />
          <button type="submit" disabled={sending || !message.trim()}
            className="w-10 h-10 rounded-full bg-brand flex items-center justify-center flex-shrink-0 disabled:opacity-40">
            <Send size={16} className="text-black" />
          </button>
        </form>
      )}
    </div>
  );
}
