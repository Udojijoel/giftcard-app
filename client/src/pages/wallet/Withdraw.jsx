import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useWallet } from '../../context/WalletContext';

export default function Withdraw() {
  const navigate = useNavigate();
  const { balance, refreshBalance } = useWallet();

  const [banks, setBanks] = useState([]);
  const [selectedBank, setSelectedBank] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const FEE = 100;

  useEffect(() => {
    api.get('/wallet/banks').then(({ data }) => {
      setBanks(data.data.bank_accounts);
      const def = data.data.bank_accounts.find((b) => b.is_default);
      if (def) setSelectedBank(def.id);
    });
  }, []);

  const numAmount = parseFloat(amount) || 0;
  const total = numAmount + FEE;
  const canWithdraw = numAmount >= 1000 && selectedBank && pin.length === 6 && parseFloat(balance) >= total;

  const handleWithdraw = async () => {
    setLoading(true);
    try {
      await api.post('/wallet/withdraw', {
        amount: numAmount,
        bank_account_id: selectedBank,
        pin,
      });
      toast.success(`₦${numAmount.toLocaleString()} withdrawal initiated!`);
      await refreshBalance();
      navigate('/wallet');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Withdrawal failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">Withdraw Funds</h1>
      </div>

      <div className="px-5 pt-6 space-y-4">
        {/* Balance Info */}
        <div className="bg-surface rounded-xl border border-white/5 p-4 flex justify-between items-center">
          <span className="text-muted text-sm">Available</span>
          <span className="text-white font-bold">₦{parseFloat(balance || 0).toLocaleString()}</span>
        </div>

        {/* Bank Selection */}
        <div>
          <label className="text-sm text-muted mb-1.5 block">To Bank Account</label>
          {banks.length === 0 ? (
            <button onClick={() => navigate('/wallet/add-bank')}
              className="w-full bg-surface border border-dashed border-white/20 rounded-xl p-4 text-center text-sm text-brand">
              + Add a bank account first
            </button>
          ) : (
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              className="bg-surface border border-white/10 rounded-xl px-4 py-3 text-white w-full focus:border-brand focus:outline-none"
            >
              <option value="">Select account</option>
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bank_name} — ****{b.account_number.slice(-4)} ({b.account_name})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Amount */}
        <div>
          <label className="text-sm text-muted mb-1.5 block">Amount (₦)</label>
          <input
            type="number"
            inputMode="numeric"
            placeholder="Minimum ₦1,000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min={1000}
          />
          <div className="flex gap-2 mt-2">
            {[5000, 10000, 20000, 50000].map((q) => (
              <button
                key={q}
                onClick={() => setAmount(String(q))}
                className="flex-1 py-1.5 text-xs rounded-lg bg-white/5 text-muted hover:text-white hover:bg-white/10 transition-colors"
              >
                ₦{(q / 1000).toFixed(0)}K
              </button>
            ))}
          </div>
        </div>

        {/* Fee Summary */}
        {numAmount >= 1000 && (
          <div className="bg-surface rounded-xl border border-white/5 divide-y divide-white/5">
            <div className="flex justify-between px-4 py-3">
              <span className="text-muted text-sm">Amount</span>
              <span className="text-white text-sm">₦{numAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between px-4 py-3">
              <span className="text-muted text-sm">Processing Fee</span>
              <span className="text-white text-sm">₦{FEE.toLocaleString()}</span>
            </div>
            <div className="flex justify-between px-4 py-3">
              <span className="text-white text-sm font-medium">Total Deducted</span>
              <span className="text-white font-bold">₦{total.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* PIN */}
        <div>
          <label className="text-sm text-muted mb-1.5 block">Confirm with PIN</label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="tracking-widest text-center text-xl"
          />
        </div>

        {parseFloat(balance) < total && numAmount > 0 && (
          <p className="text-red-400 text-xs text-center">Insufficient balance for this withdrawal</p>
        )}

        <button
          onClick={handleWithdraw}
          disabled={!canWithdraw || loading}
          className="btn-primary flex items-center justify-center gap-2"
        >
          {loading ? (
            <><div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Processing...</>
          ) : `Withdraw ₦${numAmount > 0 ? numAmount.toLocaleString() : '0'}`}
        </button>
      </div>
    </div>
  );
}
