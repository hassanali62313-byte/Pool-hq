import React from 'react';
import { X, Crown, Sparkles, CheckCircle, ShieldCheck } from 'lucide-react';

interface VipPassModalProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const VipPassModal: React.FC<VipPassModalProps> = ({ credits, onUpdateCredits, onClose }) => {
  const vipPrice = 50000;

  const handleBuyVip = () => {
    if (credits < vipPrice) {
      alert('Insufficient credits for VIP Pass. Claim free credits from your wallet!');
      return;
    }
    onUpdateCredits(credits - vipPrice);
    alert('Congratulations! VIP Elite Pass activated successfully for 30 days.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-8 rounded-3xl border border-amber-500/40 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div className="flex items-center gap-2">
            <Crown className="w-6 h-6 text-amber-500" />
            <div>
              <h2 className="text-xl font-serif font-bold text-red-600">VIP Elite Membership Pass</h2>
              <p className="text-xs text-neutral-500">Unlock high-roller perks, exclusive cues, and discounted room fees.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-red-600/10 to-amber-500/10 border border-emerald-300 space-y-3">
            <h3 className="text-base font-serif font-bold text-[#1F1A17]">VIP Member Benefits (30 Days)</h3>
            <ul className="space-y-2 text-xs text-neutral-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-600" /> <strong>+10,000 Daily Free Credits</strong> claimable in your wallet</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-600" /> <strong>3% Admin Fee</strong> instead of 5% on online matches</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-600" /> <strong>Exclusive Obsidian Gold Cue</strong> unlocked instantly</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-600" /> <strong>Priority VIP Support</strong> & Instant Cash-Out Processing</li>
            </ul>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200">
            <div>
              <span className="text-xs text-neutral-500 font-mono uppercase">VIP Pass Price</span>
              <div className="text-lg font-serif font-bold text-red-600">{vipPrice.toLocaleString()} Credits</div>
            </div>
            <button
              onClick={handleBuyVip}
              className="px-6 py-3 bg-red-600 text-white text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-red-700 shadow-md transition-all flex items-center gap-2"
            >
              <Crown className="w-4 h-4" />
              <span>Activate VIP Pass</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
