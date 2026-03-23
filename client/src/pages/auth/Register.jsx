import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const refCode = searchParams.get('ref') || '';

  const [form, setForm] = useState({
    phone: '', password: '', pin: '', confirm_pin: '',
    full_name: '', referral_code: refCode,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.pin.length !== 6) { toast.error('PIN must be 6 digits'); return; }
    if (form.pin !== form.confirm_pin) { toast.error('PINs do not match'); return; }
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }

    setLoading(true);
    try {
      await api.post('/auth/register', {
        phone: form.phone,
        password: form.password,
        pin: form.pin,
        full_name: form.full_name,
        referral_code: form.referral_code || undefined,
      });
      toast.success('OTP sent to your phone!');
      navigate('/verify-otp', { state: { phone: form.phone, purpose: 'registration' } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app flex flex-col px-5 pt-12 pb-10">
      <div className="mb-8">
        <div className="w-12 h-12 rounded-2xl bg-brand flex items-center justify-center mb-6">
          <span className="text-black font-black text-xl">C</span>
        </div>
        <h1 className="text-2xl font-bold text-white">Create Account</h1>
        <p className="text-muted text-sm mt-1">Start trading gift cards for instant Naira</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 flex-1">
        <div>
          <label className="text-sm text-muted mb-1.5 block">Full Name</label>
          <input type="text" placeholder="John Doe" value={form.full_name} onChange={update('full_name')} />
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">Phone Number</label>
          <input
            type="tel" placeholder="08012345678" value={form.phone}
            onChange={update('phone')} required inputMode="numeric"
          />
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimum 8 characters"
              value={form.password} onChange={update('password')} required className="pr-12"
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">Set 6-Digit Transaction PIN</label>
          <input
            type="password" inputMode="numeric" maxLength={6}
            placeholder="••••••" value={form.pin}
            onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            required className="tracking-widest text-center text-xl"
          />
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">Confirm PIN</label>
          <input
            type="password" inputMode="numeric" maxLength={6}
            placeholder="••••••" value={form.confirm_pin}
            onChange={(e) => setForm({ ...form, confirm_pin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            required className="tracking-widest text-center text-xl"
          />
        </div>

        {refCode && (
          <div className="bg-brand/10 border border-brand/20 rounded-xl p-3 text-sm text-brand">
            Referral code applied: <span className="font-mono font-bold">{refCode}</span>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary mt-2 flex items-center justify-center gap-2">
          {loading
            ? <><div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Creating Account...</>
            : 'Create Account'}
        </button>
      </form>

      <p className="text-center text-muted text-sm mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-brand font-medium">Sign in</Link>
      </p>
    </div>
  );
}
