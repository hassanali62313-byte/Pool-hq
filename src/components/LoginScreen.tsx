import React, { useState } from 'react';
import { Mail, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (email: string) => void;
  defaultEmail?: string;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, defaultEmail = '' }) => {
  const [email, setEmail] = useState<string>(defaultEmail);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }
    onLogin(email.trim());
  };

  const handleSocialLogin = (provider: string) => {
    const socialEmail = `player.${provider.toLowerCase()}@pool.com`;
    onLogin(socialEmail);
  };

  return (
    <div className="min-h-screen bg-[#F0FDF4] text-[#1F1A17] flex items-center justify-center p-6 select-none">
      <div className="relative w-full max-w-md p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/10 text-red-600 text-xs font-mono uppercase font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Red & Green Billiards Elite</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-red-600">Welcome to Pool Arena</h1>
          <p className="text-xs text-neutral-500">Sign in with your email or social account to enter.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-neutral-600">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 w-4 h-4 text-neutral-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-emerald-200 bg-[#F0FDF4] text-[#1F1A17] text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 text-xs font-semibold tracking-wider uppercase text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-neutral-200"></div>
          <span className="flex-shrink mx-4 text-xs font-mono uppercase text-neutral-400">or continue with</span>
          <div className="flex-grow border-t border-neutral-200"></div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => handleSocialLogin('Google')}
            className="py-2.5 px-3 rounded-xl border border-emerald-200 bg-[#F0FDF4] hover:bg-emerald-50 text-xs font-medium text-neutral-700 transition-colors flex items-center justify-center gap-2"
          >
            <span className="w-4 h-4 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-bold">G</span>
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialLogin('Facebook')}
            className="py-2.5 px-3 rounded-xl border border-emerald-200 bg-[#F0FDF4] hover:bg-emerald-50 text-xs font-medium text-neutral-700 transition-colors flex items-center justify-center gap-2"
          >
            <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-bold">f</span>
            <span>Facebook</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialLogin('Instagram')}
            className="py-2.5 px-3 rounded-xl border border-emerald-200 bg-[#F0FDF4] hover:bg-emerald-50 text-xs font-medium text-neutral-700 transition-colors flex items-center justify-center gap-2"
          >
            <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-amber-500 via-red-600 to-purple-600 text-white text-[10px] flex items-center justify-center font-bold">📷</span>
            <span>Instagram</span>
          </button>
        </div>

        <div className="pt-2 text-center">
          <p className="text-[11px] text-neutral-500 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Super Admin: <code className="text-red-600 font-mono">hassan.ali62313@gmail.com</code></span>
          </p>
        </div>
      </div>
    </div>
  );
};
