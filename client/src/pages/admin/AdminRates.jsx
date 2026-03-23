// AdminRates.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

export default function AdminRates() {
  const navigate = useNavigate();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState({});
  const [saving, setSaving] = useState(null);

  useEffect(() => {
    api.get('/admin/rates').then(({ data }) => setRates(data.data.rates))
      .finally(() => setLoading(false));
  }, []);

  const handleEdit = (id, value) => {
    setEditing((prev) => ({ ...prev, [id]: value }));
  };

  const saveRate = async (rate) => {
    const newRate = editing[rate.id];
    if (!newRate || isNaN(parseFloat(newRate))) { toast.error('Enter valid rate'); return; }
    setSaving(rate.id);
    try {
      await api.patch(`/admin/rates/${rate.id}`, { rate_per_dollar: parseFloat(newRate) });
      setRates((prev) => prev.map((r) => r.id === rate.id ? { ...r, rate_per_dollar: parseFloat(newRate) } : r));
      setEditing((prev) => { const n = { ...prev }; delete n[rate.id]; return n; });
      toast.success('Rate updated');
    } catch { toast.error('Failed to update rate'); }
    finally { setSaving(null); }
  };

  const grouped = rates.reduce((acc, r) => {
    const key = r.card_brand?.name;
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate('/admin')} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">Manage Rates</h1>
      </div>

      <div className="px-5 pt-5 space-y-5">
        {loading ? (
          Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
        ) : (
          Object.entries(grouped).map(([brandName, brandRates]) => (
            <div key={brandName} className="bg-surface rounded-2xl border border-white/5 overflow-hidden">
              <div className="px-4 py-3 border-b border-white/5">
                <p className="text-white font-semibold text-sm">{brandName}</p>
              </div>
              <div className="divide-y divide-white/5">
                {brandRates.map((rate) => (
                  <div key={rate.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex-1">
                      <p className="text-white text-xs font-medium">${parseFloat(rate.denomination).toFixed(0)} {rate.card_type}</p>
                      <p className="text-muted text-[10px]">Current: ₦{parseFloat(rate.rate_per_dollar).toLocaleString()}/$</p>
                    </div>
                    <input
                      type="number"
                      value={editing[rate.id] ?? rate.rate_per_dollar}
                      onChange={(e) => handleEdit(rate.id, e.target.value)}
                      className="w-28 bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-white text-sm focus:border-brand focus:outline-none text-right"
                    />
                    {editing[rate.id] !== undefined && (
                      <button onClick={() => saveRate(rate)} disabled={saving === rate.id}
                        className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center flex-shrink-0">
                        {saving === rate.id
                          ? <div className="w-3 h-3 border border-black/30 border-t-black rounded-full animate-spin" />
                          : <Save size={13} className="text-black" />}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
