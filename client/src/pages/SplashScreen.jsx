// SplashScreen.jsx
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function SplashScreen() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => navigate(user ? '/' : '/welcome'), 2000);
    return () => clearTimeout(timer);
  }, [loading, user]);

  return (
    <div className="min-h-screen bg-app flex flex-col items-center justify-center">
      <div className="relative">
        <div className="w-20 h-20 rounded-3xl bg-brand flex items-center justify-center animate-[bounce_1s_ease-in-out_2]">
          <span className="text-black font-black text-4xl">C</span>
        </div>
        <div className="absolute inset-0 rounded-3xl bg-brand/30 animate-ping" />
      </div>
      <p className="mt-6 text-white font-bold text-2xl tracking-tight">CardSwap</p>
      <p className="text-muted text-sm mt-1">Trade smarter, earn faster</p>
    </div>
  );
}

export default SplashScreen;
