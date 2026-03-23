import { useNavigate } from 'react-router-dom';
import {
  User, Shield, Bell, Moon, LogOut, ChevronRight,
  CheckCircle, Clock, XCircle, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const KYC_CONFIG = {
  VERIFIED:   { label: 'Verified',    icon: CheckCircle,   color: 'text-green-400',  bg: 'bg-green-400/10' },
  PENDING:    { label: 'Under Review', icon: Clock,        color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  UNVERIFIED: { label: 'Not Verified', icon: AlertTriangle, color: 'text-orange-400', bg: 'bg-orange-400/10' },
  REJECTED:   { label: 'Rejected',    icon: XCircle,      color: 'text-red-400',    bg: 'bg-red-400/10' },
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const kyc = KYC_CONFIG[user?.kyc_status] || KYC_CONFIG.UNVERIFIED;
  const KycIcon = kyc.icon;

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.phone?.slice(-2) || '??';

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/welcome');
  };

  const MENU_ITEMS = [
    {
      section: 'Account',
      items: [
        { icon: User, label: 'Personal Information', sub: user?.full_name || 'Add your name', action: () => {} },
        {
          icon: KycIcon,
          label: 'KYC Verification',
          sub: kyc.label,
          subColor: kyc.color,
          action: () => user?.kyc_status !== 'VERIFIED' && navigate('/kyc'),
        },
      ],
    },
    {
      section: 'Security',
      items: [
        { icon: Shield, label: 'Change PIN', sub: 'Update your transaction PIN', action: () => {} },
        { icon: Shield, label: 'Change Password', sub: 'Update your login password', action: () => navigate('/forgot-password') },
      ],
    },
    {
      section: 'Preferences',
      items: [
        { icon: Bell, label: 'Notifications', sub: 'Manage alerts & push notifications', action: () => {} },
        { icon: Moon, label: 'Appearance', sub: 'Dark mode enabled', action: () => {} },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-app pb-24">
      {/* Header */}
      <div className="px-5 pt-12 pb-6 bg-surface">
        <h1 className="text-xl font-bold text-white mb-5">Profile</h1>

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-brand flex items-center justify-center text-black font-bold text-xl">
            {initials}
          </div>
          <div>
            <p className="text-white font-semibold text-base">{user?.full_name || 'Add your name'}</p>
            <p className="text-muted text-sm">{user?.phone}</p>
            <div className={`flex items-center gap-1.5 mt-1.5 ${kyc.color}`}>
              <KycIcon size={12} />
              <span className="text-xs font-medium">{kyc.label}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 space-y-5">
        {MENU_ITEMS.map(({ section, items }) => (
          <div key={section}>
            <p className="text-xs text-muted uppercase tracking-wider mb-2 px-1">{section}</p>
            <div className="bg-surface rounded-2xl border border-white/5 divide-y divide-white/5">
              {items.map(({ icon: Icon, label, sub, subColor, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className="w-full flex items-center gap-3 px-4 py-4 active:bg-white/5 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
                    <Icon size={16} className="text-muted" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-white text-sm font-medium">{label}</p>
                    <p className={`text-xs mt-0.5 ${subColor || 'text-muted'}`}>{sub}</p>
                  </div>
                  <ChevronRight size={14} className="text-muted" />
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* App Info */}
        <div className="text-center py-2">
          <p className="text-muted text-xs">CardSwap v1.0.0</p>
          <p className="text-muted text-xs mt-0.5">Fast · Secure · Trusted</p>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl border border-red-500/20 text-red-400 font-medium text-sm"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
}
