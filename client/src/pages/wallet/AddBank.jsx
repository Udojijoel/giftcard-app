import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const NIGERIAN_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Citibank', code: '023' },
  { name: 'EcoBank', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Heritage Bank', code: '030' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '090267' },
  { name: 'Moniepoint', code: '090405' },
  { name: 'OPay', code: '100004' },
  { name: 'Opay Digital Services', code: '304' },
  { name: 'Palmpay', code: '100033' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Standard Chartered', code: '068' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'SunTrust Bank', code: '100' },
  { name: 'Union Bank', code: '032' },
  { name: 'United Bank for Africa (UBA)', code: '033' },
  { name: 'Unity Bank', code: '215' },
  { name: 'VFD Microfinance Bank', code: '090110' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

export default function AddBank() {
  const navigate = useNavigate();
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBank, setSelectedBank] = useState(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showBankList, setShowBankList] = useState(false);

  const filteredBanks = NIGERIAN_BANKS.filter((b) =>
    b.name.toLowerCase().includes(bankSearch.toLowerCase())
  );

  useEffect(() => {
    if (accountNumber.length === 10 && selectedBank) {
      verifyAccount();
    }
  }, [accountNumber, selectedBank]);

  const verifyAccount = async () => {
    setVerifying(true);
    setAccountName('');
    try {
      const { data } = await api.post('/wallet/add-bank', {
        bank_name: selectedBank.name,
        bank_code: selectedBank.code,
        account_number: accountNumber,
        verify_only: true,
      });
      setAccountName(data.data?.account_name || '');
    } catch {
      setAccountName('');
      toast.error('Could not verify account number');
    } finally {
      setVerifying(false); }
  };

  const handleSave = async () => {
    if (!accountName) { toast.error('Verify account number first'); return; }
    setSaving(true);
    try {
      await api.post('/wallet/add-bank', {
        bank_name: selectedBank.name,
        bank_code: selectedBank.code,
        account_number: accountNumber,
      });
      toast.success('Bank account added!');
      navigate('/wallet');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add bank');
    } finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen bg-app pb-10">
      <div className="flex items-center gap-3 px-5 pt-12 pb-4 bg-surface">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-base font-semibold text-white">Add Bank Account</h1>
      </div>

      <div className="px-5 pt-6 space-y-4">
        {/* Bank Selector */}
        <div>
          <label className="text-sm text-muted mb-1.5 block">Select Bank</label>
          <button
            onClick={() => setShowBankList(!showBankList)}
            className="w-full bg-surface border border-white/10 rounded-xl px-4 py-3 text-left flex justify-between items-center"
          >
            <span className={selectedBank ? 'text-white' : 'text-muted'}>
              {selectedBank?.name || 'Choose your bank'}
            </span>
            <span className="text-muted text-xs">{showBankList ? '▲' : '▼'}</span>
          </button>

          {showBankList && (
            <div className="mt-1 bg-surface border border-white/10 rounded-xl overflow-hidden">
              <div className="p-3 border-b border-white/5">
                <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-2">
                  <Search size={14} className="text-muted" />
                  <input
                    type="text"
                    placeholder="Search bank..."
                    value={bankSearch}
                    onChange={(e) => setBankSearch(e.target.value)}
                    className="flex-1 bg-transparent border-none text-white text-sm focus:outline-none p-0"
                  />
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto">
                {filteredBanks.map((bank) => (
                  <button
                    key={bank.code}
                    onClick={() => { setSelectedBank(bank); setShowBankList(false); setBankSearch(''); }}
                    className="w-full px-4 py-3 text-left text-sm text-white hover:bg-white/5 border-b border-white/5 last:border-0"
                  >
                    {bank.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Account Number */}
        <div>
          <label className="text-sm text-muted mb-1.5 block">Account Number</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit account number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
          />
        </div>

        {/* Account Name */}
        {verifying && (
          <div className="flex items-center gap-2 py-2">
            <div className="w-4 h-4 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
            <span className="text-muted text-sm">Verifying account...</span>
          </div>
        )}
        {accountName && !verifying && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
            <p className="text-xs text-muted mb-0.5">Account Name</p>
            <p className="text-green-400 font-semibold">{accountName}</p>
          </div>
        )}

        <button
          onClick={handleSave}
          disabled={!accountName || saving}
          className="btn-primary flex items-center justify-center gap-2"
        >
          {saving ? (
            <><div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Saving...</>
          ) : 'Save Bank Account'}
        </button>
      </div>
    </div>
  );
}
