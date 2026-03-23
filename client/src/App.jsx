import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';

import SplashScreen from './pages/SplashScreen';
import Welcome from './pages/Welcome';
import Register from './pages/auth/Register';
import VerifyOtp from './pages/auth/VerifyOtp';
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import KYCScreen from './pages/auth/KYCScreen';

import Dashboard from './pages/Dashboard';
import SellCard from './pages/trade/SellCard';
import TradeStatus from './pages/trade/TradeStatus';
import TradeHistory from './pages/trade/TradeHistory';
import TradeDetail from './pages/trade/TradeDetail';

import Wallet from './pages/wallet/Wallet';
import AddBank from './pages/wallet/AddBank';
import Withdraw from './pages/wallet/Withdraw';

import Support from './pages/support/Support';
import TicketDetail from './pages/support/TicketDetail';
import NewTicket from './pages/support/NewTicket';

import ReferEarn from './pages/ReferEarn';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminTrades from './pages/admin/AdminTrades';
import AdminUsers from './pages/admin/AdminUsers';
import AdminRates from './pages/admin/AdminRates';
import AdminSupport from './pages/admin/AdminSupport';

import BottomNav from './components/shared/BottomNav';
import PWAInstallBanner from './components/shared/PWAInstallBanner';
import OfflineBanner from './components/shared/OfflineBanner';

/** Protected route — redirect to /login if not authenticated */
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center min-h-screen bg-app"><div className="spinner" /></div>;
  return user ? children : <Navigate to="/login" replace />;
};

/** Admin-only route */
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

/** Layout wrapper — shows BottomNav for authenticated users */
const AppLayout = ({ children }) => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-app text-white max-w-md mx-auto relative">
      <OfflineBanner />
      {children}
      {user && <BottomNav />}
      <PWAInstallBanner />
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WalletProvider>
          <AppLayout>
            <Routes>
              {/* Public */}
              <Route path="/splash" element={<SplashScreen />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-otp" element={<VerifyOtp />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Protected */}
              <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
              <Route path="/kyc" element={<PrivateRoute><KYCScreen /></PrivateRoute>} />

              <Route path="/sell" element={<PrivateRoute><SellCard /></PrivateRoute>} />
              <Route path="/trades" element={<PrivateRoute><TradeHistory /></PrivateRoute>} />
              <Route path="/trades/active" element={<PrivateRoute><TradeStatus /></PrivateRoute>} />
              <Route path="/trades/:id" element={<PrivateRoute><TradeDetail /></PrivateRoute>} />

              <Route path="/wallet" element={<PrivateRoute><Wallet /></PrivateRoute>} />
              <Route path="/wallet/add-bank" element={<PrivateRoute><AddBank /></PrivateRoute>} />
              <Route path="/wallet/withdraw" element={<PrivateRoute><Withdraw /></PrivateRoute>} />

              <Route path="/support" element={<PrivateRoute><Support /></PrivateRoute>} />
              <Route path="/support/new" element={<PrivateRoute><NewTicket /></PrivateRoute>} />
              <Route path="/support/:id" element={<PrivateRoute><TicketDetail /></PrivateRoute>} />

              <Route path="/refer" element={<PrivateRoute><ReferEarn /></PrivateRoute>} />
              <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
              <Route path="/notifications" element={<PrivateRoute><Notifications /></PrivateRoute>} />

              {/* Admin */}
              <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/admin/trades" element={<AdminRoute><AdminTrades /></AdminRoute>} />
              <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
              <Route path="/admin/rates" element={<AdminRoute><AdminRates /></AdminRoute>} />
              <Route path="/admin/support" element={<AdminRoute><AdminSupport /></AdminRoute>} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>

          <Toaster
            position="top-center"
            toastOptions={{
              style: { background: '#1a1a1a', color: '#fff', border: '1px solid #333' },
              success: { iconTheme: { primary: '#00C896', secondary: '#fff' } },
              duration: 4000,
            }}
          />
        </WalletProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
