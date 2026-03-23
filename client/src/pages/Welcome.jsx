import { useNavigate } from 'react-router-dom';
import { Shield, Zap, TrendingUp } from 'lucide-react';

const FEATURES = [
  { icon: Zap, title: 'Instant Payouts', desc: 'Get paid within 5 minutes of approval' },
  { icon: Shield, title: 'Bank-Level Security', desc: 'KYC verified, encrypted transactions' },
  { icon: TrendingUp, title: 'Best Rates', desc: 'Competitive rates on 30+ gift card brands' },
];

export default function Welcome() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-app flex flex-col px-5 pt-16 pb-10">
      <div className="flex-1 flex flex-col justify-center">
        <div className="w-16 h-16 rounded-3xl bg-brand flex items-center justify-center mb-8">
          <span className="text-black font-black text-3xl">C</span>
        </div>

        <h1 className="text-3xl font-bold text-white leading-tight mb-3">
          Trade Gift Cards<br />
          <span className="text-brand">for Instant Naira</span>
        </h1>
        <p className="text-muted text-base leading-relaxed mb-10">
          Nigeria's fastest gift card trading platform. Sell Amazon, iTunes, Steam and 30+ brands directly to your bank account.
        </p>

        <div className="space-y-4 mb-10">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center flex-shrink-0">
                <Icon size={18} className="text-brand" />
              </div>
              <div>
                <p className="text-white font-medium text-sm">{title}</p>
                <p className="text-muted text-xs mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <button onClick={() => navigate('/register')} className="btn-primary">
          Get Started — It's Free
        </button>
        <button onClick={() => navigate('/login')} className="btn-secondary">
          I Already Have an Account
        </button>
      </div>

      <p className="text-center text-muted text-xs mt-4">
        By continuing, you agree to our Terms of Service & Privacy Policy
      </p>
    </div>
  );
}
