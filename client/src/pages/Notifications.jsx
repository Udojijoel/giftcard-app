// Notifications.jsx
import { useEffect, useState } from 'react';
import { ArrowLeft, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Skeleton from '../components/shared/Skeleton';

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/notifications').then(({ data }) => setNotifications(data.data.notifications))
      .finally(() => setLoading(false));
    api.patch('/notifications/read-all').catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-app pb-24">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">Notifications</h1>
      </div>
      <div className="px-5 pt-4 space-y-2">
        {loading ? (
          Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        ) : notifications.length === 0 ? (
          <div className="text-center py-16">
            <Bell size={32} className="text-muted mx-auto mb-3" />
            <p className="text-muted text-sm">No notifications yet</p>
          </div>
        ) : notifications.map((n) => (
          <div key={n.id} className={`bg-surface rounded-xl border p-4 ${n.is_read ? 'border-white/5' : 'border-brand/20'}`}>
            <div className="flex items-start gap-3">
              <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${n.is_read ? 'bg-white/20' : 'bg-brand'}`} />
              <div>
                <p className="text-white text-sm font-medium">{n.title}</p>
                <p className="text-muted text-xs mt-0.5 leading-relaxed">{n.body}</p>
                <p className="text-muted text-[10px] mt-1.5">
                  {new Date(n.created_at).toLocaleString('en-NG')}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
