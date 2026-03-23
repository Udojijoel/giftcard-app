// AdminUsers.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Lock, Unlock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [freezing, setFreezing] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api.get(`/admin/users?search=${search}`).then(({ data }) => setUsers(data.data.users))
        .finally(() => setLoading(false));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const toggleFreeze = async (user) => {
    setFreezing(user.id);
    try {
      const { data } = await api.patch(`/admin/users/${user.id}/freeze`);
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_frozen: data.data.is_frozen } : u));
      toast.success(data.message);
    } catch { toast.error('Failed'); }
    finally { setFreezing(null); }
  };

  const KYC_COLOR = { VERIFIED: 'text-green-400', PENDING: 'text-yellow-400', UNVERIFIED: 'text-muted', REJECTED: 'text-red-400' };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate('/admin')} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">Users</h1>
      </div>

      <div className="px-5 pt-4">
        <div className="flex items-center gap-2 bg-surface border border-white/10 rounded-xl px-4 py-3 mb-4">
          <Search size={15} className="text-muted" />
          <input type="text" placeholder="Search by name or phone..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent border-none text-white text-sm focus:outline-none p-0" />
        </div>

        <div className="space-y-2">
          {loading ? (
            Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
          ) : users.map((user) => (
            <div key={user.id} className={`bg-surface border rounded-xl p-4 flex items-center gap-3 ${user.is_frozen ? 'border-red-500/20' : 'border-white/5'}`}>
              <div className="w-9 h-9 rounded-xl bg-brand/10 flex items-center justify-center flex-shrink-0 text-brand font-bold text-sm">
                {(user.full_name || user.phone).slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{user.full_name || 'No name'}</p>
                <p className="text-muted text-xs">{user.phone}</p>
                <p className={`text-[10px] mt-0.5 ${KYC_COLOR[user.kyc_status]}`}>{user.kyc_status}</p>
              </div>
              <button onClick={() => toggleFreeze(user)} disabled={freezing === user.id}
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${user.is_frozen ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                {freezing === user.id
                  ? <div className="w-4 h-4 border border-white/30 border-t-white rounded-full animate-spin" />
                  : user.is_frozen
                    ? <Unlock size={14} className="text-green-400" />
                    : <Lock size={14} className="text-red-400" />}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
