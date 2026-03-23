import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plus, ArrowDownLeft, ArrowUpRight, Building2, ChevronRight } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import api from '../../services/api';
import Skeleton from '../../components/shared/Skeleton';

export default function Wallet() {
  const navigate = useNavigate();
  const { balance, loading: balanceLoading, refreshBalance } = useWallet();
  const [showBalance, setShowBalance] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [banks, setBanks] = useState([]);
  const [txLoading, setTxLoading] = useState(true);

  useEffect(() => {
    refreshBalance();
    Promise.all([
      api.get('/wallet/transactions?limit=10'),
      api.get('/wallet/banks'),
    ]).then(([txRes, bankRes]) => {
      setTransactions(txRes.data.data.transactions);
      setBanks(bankRes.data.data.bank_accounts);
    }).finally(() => setTxLoading(false));
  }, []);

  const TX_ICON = {
    CREDIT: { icon: ArrowDownLeft, color: 'text-green-400', bg: 'bg-green-400/10' },
    DEBIT:  { icon: ArrowUpRight,  color: 'text-red-400',   bg: 'bg-red-400/10' },
    FEE:    { icon: ArrowUpRight,  color: 'text-muted',     bg: 'bg-white/5' },
  };

  return (
    <div className="min-h-screen bg-app pb-24">
      {/* Header */}
      <div className="px-5 pt-12 pb-6 bg-surface">
        <h1 className="text-xl font-bold text-white mb-5">My Wallet</h1>

        {/* Balance Card */}
        <div className="bg-brand/10 border border-brand/20 rounded-2xl p-5 mb-4">
          <div className="flex justify-between items-start mb-1">
            <p className="text-sm text-muted">Available Balance</p>
            <button onClick={() => setShowBalance(!showBalance)} className="text-muted">
              {showBalance ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {balanceLoading ? (
            <Skeleton className="h-9 w-44 mt-1" />
          ) : (
            <p className="text-3xl font-bold text-white">
              {showBalance
                ? `₦${parseFloat(balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
                : '₦ ••••••'}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <button
          onClick={() => navigate('/wallet/withdraw')}
          disabled={parseFloat(balance) < 1000}
          className="w-full py-3.5 rounded-2xl bg-brand text-black font-bold text-sm disabled:opacity-40"
        >
          Withdraw to Bank
        </button>
        {parseFloat(balance) < 1000 && (
          <p className="text-xs text-muted text-center mt-2">Minimum withdrawal is ₦1,000</p>
        )}
      </div>

      <div className="px-5 pt-5 space-y-5">
        {/* Bank Accounts */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-semibold text-white">Bank Accounts</h2>
            <button onClick={() => navigate('/wallet/add-bank')} className="text-brand text-xs flex items-center gap-1">
              <Plus size={12} /> Add Bank
            </button>
          </div>
          {banks.length === 0 ? (
            <button
              onClick={() => navigate('/wallet/add-bank')}
              className="w-full bg-surface border border-dashed border-white/20 rounded-xl p-4 flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center">
                <Building2 size={16} className="text-muted" />
              </div>
              <div className="text-left">
                <p className="text-white text-sm font-medium">Add a bank account</p>
                <p className="text-muted text-xs">Required for withdrawals</p>
              </div>
              <ChevronRight size={16} className="text-muted ml-auto" />
            </button>
          ) : (
            <div className="space-y-2">
              {banks.map((bank) => (
                <div key={bank.id} className="bg-surface border border-white/5 rounded-xl p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-brand/10 flex items-center justify-center">
                    <Building2 size={16} className="text-brand" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white text-sm font-medium">{bank.account_name}</p>
                    <p className="text-muted text-xs">{bank.bank_name} · ****{bank.account_number.slice(-4)}</p>
                  </div>
                  {bank.is_default && (
                    <span className="text-[10px] bg-brand/10 text-brand px-2 py-0.5 rounded-full">Default</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Transactions */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-semibold text-white">Recent Transactions</h2>
            <button className="text-brand text-xs">View All</button>
          </div>

          {txLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-muted text-sm text-center py-8">No transactions yet</p>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => {
                const cfg = TX_ICON[tx.type] || TX_ICON.FEE;
                const TxIcon = cfg.icon;
                return (
                  <div key={tx.id} className="bg-surface rounded-xl border border-white/5 p-4 flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                      <TxIcon size={16} className={cfg.color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{tx.description}</p>
                      <p className="text-muted text-xs mt-0.5">
                        {new Date(tx.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <p className={`text-sm font-bold flex-shrink-0 ${tx.type === 'CREDIT' ? 'text-green-400' : 'text-red-400'}`}>
                      {tx.type === 'CREDIT' ? '+' : '-'}₦{parseFloat(tx.amount).toLocaleString()}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
