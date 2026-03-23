import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function VerifyOtp() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { login } = useAuth();

  const phone = state?.phone;
  const purpose = state?.purpose || 'registration';

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!phone) { navigate('/register'); return; }
    inputRefs.current[0]?.focus();
    const timer = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
    if (newOtp.every((d) => d !== '')) handleSubmit(newOtp.join(''));
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (code) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', {
        phone, otp: code, purpose,
      });
      if (purpose === 'registration') {
        login(data.data.user, data.data.accessToken);
        toast.success('Account created! Complete your KYC to start trading.');
        navigate('/kyc');
      } else {
        toast.success('OTP verified');
        navigate('/forgot-password', { state: { phone, verified: true } });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (countdown > 0) return;
    setResending(true);
    try {
      await api.post('/auth/register', { phone, resend: true });
      setCountdown(60);
      toast.success('New OTP sent!');
    } catch {
      toast.error('Failed to resend OTP');
    } finally {
      setResending(false); }
  };

  return (
    <div className="min-h-screen bg-app flex flex-col px-5 pt-16 pb-10">
      <div className="mb-10">
        <h1 className="text-2xl font-bold text-white">Enter OTP</h1>
        <p className="text-muted text-sm mt-2">
          We sent a 6-digit code to{' '}
          <span className="text-white font-medium">{phone}</span>
        </p>
      </div>

      <div className="flex gap-3 justify-center mb-8">
        {otp.map((digit, i) => (
          <input
            key={i}
            ref={(el) => (inputRefs.current[i] = el)}
            type="text" inputMode="numeric" maxLength={1}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border
              ${digit ? 'border-brand bg-brand/10' : 'border-white/10 bg-surface'}
              focus:border-brand focus:outline-none transition-all`}
          />
        ))}
      </div>

      {loading && (
        <div className="flex justify-center mb-6">
          <div className="w-8 h-8 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
        </div>
      )}

      <div className="text-center">
        {countdown > 0 ? (
          <p className="text-muted text-sm">Resend OTP in <span className="text-white">{countdown}s</span></p>
        ) : (
          <button onClick={resendOtp} disabled={resending} className="text-brand text-sm font-medium">
            {resending ? 'Sending...' : 'Resend OTP'}
          </button>
        )}
      </div>
    </div>
  );
}
