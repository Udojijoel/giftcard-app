import { createContext, useContext, useState, useCallback } from 'react';
import api from '../services/api';

const WalletContext = createContext(null);

export const WalletProvider = ({ children }) => {
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshBalance = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/wallet/balance');
      setBalance(data.data.balance);
    } catch {}
    finally { setLoading(false); }
  }, []);

  return (
    <WalletContext.Provider value={{ balance, loading, refreshBalance, setBalance }}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
};
