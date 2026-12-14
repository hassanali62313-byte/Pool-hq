import React, { useState } from 'react';
import { X, Users, Copy, Check, Sparkles, Share2 } from 'lucide-react';

interface ReferralModalProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const ReferralModal: React.FC<ReferralModalProps> = ({ credits, onUpdateCredits, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [simulatedFriends, setSimulatedFriends] = useState(2);
  const referralCode = 'POOL-ELITE-992';
  const referralLink = `https://pool-elite.game/invite?code=${referralCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSimulateFriendJoin = () => {
    setSimulatedFriends(prev => prev + 1);
    const bonus = 10000;
    onUpdateCredits(credits + bonus);
    alert('Friend joined via your referral link! +10,000 Credits added to your wallet.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-red-600">Invite & Earn Referral Program</h2>
            <p className="text-xs text-neutral-500">Share your invite link with friends and earn 10,000 Credits per join.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-2">
            <span className="text-xs font-mono uppercase text-neutral-500">Your Shareable Referral Link</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="w-full px-3 py-2.5 rounded-xl border border-emerald-300 bg-white text-xs font-mono text-neutral-700 focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-1">
              <span className="text-[10px] font-mono text-neutral-500 uppercase">Friends Referred</span>
              <div className="text-xl font-serif font-bold text-emerald-700">{simulatedFriends} Players</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-1">
              <span className="text-[10px] font-mono text-neutral-500 uppercase">Total Earned</span>
              <div className="text-xl font-serif font-bold text-red-600">{(simulatedFriends * 10000).toLocaleString()} Cr</div>
            </div>
          </div>

          <button
            onClick={handleSimulateFriendJoin}
            className="w-full py-3 bg-red-600 text-white text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-red-700 transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" />
            <span>Simulate Friend Join (+10,000 Cr Bonus)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
