import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ identifier: '', password: '', pin: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.pin.length !== 6) { toast.error('Enter your 6-digit PIN'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.data.user, data.data.accessToken);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app flex flex-col px-5 pt-16 pb-10">
      <div className="mb-10">
        <div className="w-12 h-12 rounded-2xl bg-brand flex items-center justify-center mb-6">
          <span className="text-black font-black text-xl">C</span>
        </div>
        <h1 className="text-2xl font-bold text-white">Welcome back</h1>
        <p className="text-muted text-sm mt-1">Sign in to your CardSwap account</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 flex-1">
        <div>
          <label className="text-sm text-muted mb-1.5 block">Phone or Email</label>
          <input
            type="text"
            placeholder="08012345678 or you@email.com"
            value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label className="text-sm text-muted mb-1.5 block">6-Digit PIN</label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            value={form.pin}
            onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            required
            className="tracking-widest text-center text-xl"
          />
        </div>

        <div className="text-right">
          <Link to="/forgot-password" className="text-sm text-brand">Forgot password?</Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary mt-4 flex items-center justify-center gap-2"
        >
          {loading ? (
            <><div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Signing in...</>
          ) : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-muted text-sm mt-6">
        Don't have an account?{' '}
        <Link to="/register" className="text-brand font-medium">Create one</Link>
      </p>
    </div>
  );
}
