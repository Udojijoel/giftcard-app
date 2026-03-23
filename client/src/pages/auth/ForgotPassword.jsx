// ForgotPassword.jsx
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [step, setStep] = useState(state?.verified ? 2 : 0);
  const [phone, setPhone] = useState(state?.phone || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { phone });
      toast.success('OTP sent!');
      setStep(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    setLoading(true);
    try {
      await api.post('/auth/verify-otp', { phone, otp, purpose: 'reset_password' });
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  const resetPassword = async () => {
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { phone, new_password: password });
      toast.success('Password reset! Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-app px-5 pt-12 pb-10">
      <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center mb-8">
        <ArrowLeft size={18} />
      </button>
      <h1 className="text-2xl font-bold text-white mb-1">Reset Password</h1>
      <p className="text-muted text-sm mb-8">
        {step === 0 ? "Enter your phone number" : step === 1 ? "Enter the OTP sent to your phone" : "Choose a new password"}
      </p>

      <div className="space-y-4">
        {step === 0 && (
          <>
            <input type="tel" placeholder="08012345678" value={phone}
              onChange={(e) => setPhone(e.target.value)} inputMode="numeric" />
            <button onClick={sendOtp} disabled={loading || !phone} className="btn-primary flex items-center justify-center gap-2">
              {loading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : null}
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </>
        )}
        {step === 1 && (
          <>
            <input type="text" inputMode="numeric" maxLength={6} placeholder="6-digit OTP"
              value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="tracking-widest text-center text-xl" />
            <button onClick={verifyOtp} disabled={loading || otp.length !== 6} className="btn-primary">
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </>
        )}
        {step === 2 && (
          <>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} placeholder="New password (min 8 chars)"
                value={password} onChange={(e) => setPassword(e.target.value)} className="pr-12" />
              <button type="button" onClick={() => setShowPw(!showPw)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted">
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button onClick={resetPassword} disabled={loading || password.length < 8} className="btn-primary">
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
