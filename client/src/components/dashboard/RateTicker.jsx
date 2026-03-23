import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function RateTicker() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/rates').then(({ data }) => {
      setBrands(data.data.filter((b) => b.rates.length > 0).slice(0, 15));
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex gap-3 px-5 overflow-x-auto">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex-shrink-0 w-28 h-16 rounded-xl bg-white/5 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="flex gap-3 px-5 overflow-x-auto pb-1"
      style={{ scrollbarWidth: 'none' }}
    >
      {brands.map((brand) => {
        const topRate = brand.rates.find((r) => r.card_type === 'eCode') || brand.rates[0];
        return (
          <button
            key={brand.id}
            onClick={() => navigate('/sell')}
            className="flex-shrink-0 bg-surface border border-white/5 rounded-xl p-3 text-left w-32 active:scale-95 transition-transform"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              {brand.logo_url ? (
                <img src={brand.logo_url} alt={brand.name} className="w-5 h-5 object-contain" />
              ) : (
                <div className="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-[9px] font-bold text-muted">
                  {brand.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="text-white text-xs font-medium truncate">{brand.name}</span>
            </div>
            <p className="text-brand text-xs font-bold">
              ₦{topRate?.rate_per_dollar?.toLocaleString()}<span className="text-muted font-normal">/$</span>
            </p>
          </button>
        );
      })}
    </div>
  );
}
