import React, { useState } from 'react';
import { Mail, ArrowRight, ShieldCheck, X, User, CheckCircle2 } from 'lucide-react';
import { SUPER_ADMIN_EMAIL } from '../utils/progression';
import { isSupabaseConfigured, signInWithSupabaseMagicLink } from '../utils/supabase';

interface LoginScreenProps {
  currentEmail: string | null;
  onLogin: (email: string) => { ok: boolean; error?: string };
  onContinueAsGuest: () => void;
  onClose?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  currentEmail,
  onLogin,
  onContinueAsGuest,
  onClose,
}) => {
  const [email, setEmail] = useState<string>(currentEmail || '');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sending, setSending] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setNotice(null);

    if (isSupabaseConfigured) {
      setSending(true);
      const otpRes = await signInWithSupabaseMagicLink(cleaned);
      setSending(false);
      if (!otpRes.ok) {
        setError(otpRes.error || 'Could not send sign-in link.');
        return;
      }
      setNotice('Check your email for your secure sign-in link to sync your profile.');
      return;
    }

    const res = onLogin(cleaned);
    if (!res.ok) {
      setError(res.error || 'Unable to sign in with this email.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm text-[#1F1A17] dark:text-[#F5EFE6] flex items-center justify-center p-4 select-none">
      <div className="relative w-full max-w-md p-6 sm:p-8 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-emboss-surface btn-emboss-sm absolute top-4 right-4 p-2 rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="text-center space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#9E1B24] dark:text-[#F0525B] font-bold">
            Profile Sync · +20 Free Welcome Credits
          </div>
          <h2 className="text-2xl font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6]">Save Your Hub Profile</h2>
          <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">
            Sign in with your email to save your Credits, XP level, Locker skins, and receive <strong className="text-[#9E1B24] dark:text-[#F3D078]">20 FREE Welcome Credits</strong> on your first sign-in.
          </p>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-100 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 text-xs font-semibold">
            {error}
          </div>
        )}

        {notice && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-neutral-600 dark:text-[#C4B5A7]">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400 dark:text-[#9A8B7E]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                  setNotice(null);
                }}
                placeholder="player@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-white dark:bg-[#0F0C0B] text-[#1F1A17] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#9E1B24]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full py-3.5 text-xs font-bold tracking-wider uppercase btn-emboss-crimson rounded-xl flex items-center justify-center gap-2 disabled:opacity-70"
          >
            <span>
              {sending
                ? 'Sending Link...'
                : isSupabaseConfigured
                ? 'Email Sign-In Link'
                : 'Save & Sign In'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <button
          type="button"
          onClick={onContinueAsGuest}
          className="w-full py-2.5 text-xs font-bold btn-emboss-surface rounded-xl flex items-center justify-center gap-2"
        >
          <User className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
          <span>{currentEmail ? 'Switch to Guest Mode' : 'Continue Playing as Guest'}</span>
        </button>

        <div className="pt-1 text-center">
          <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>Admin Access: <code className="text-[#9E1B24] dark:text-[#F3D078] font-mono">{SUPER_ADMIN_EMAIL}</code></span>
          </p>
        </div>
      </div>
    </div>
  );
};
