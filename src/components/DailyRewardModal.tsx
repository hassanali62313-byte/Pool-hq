import React, { useState } from 'react';
import { X, Gift, Sparkles, Trophy, Clock, CheckCircle } from 'lucide-react';

interface DailyRewardModalProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({ credits, onUpdateCredits, onClose }) => {
  const [spun, setSpun] = useState(false);
  const [rewardWon, setRewardWon] = useState<number | null>(null);
  const [streakDays, setStreakDays] = useState(5);
  const [claimedStreak, setClaimedStreak] = useState(false);

  const handleSpin = () => {
    if (spun) return;
    const rewards = [1000, 2500, 5000, 10000, 25000, 50000];
    const won = rewards[Math.floor(Math.random() * rewards.length)];
    setRewardWon(won);
    setSpun(true);
    onUpdateCredits(credits + won);
  };

  const handleClaimStreak = () => {
    if (claimedStreak) return;
    const bonus = streakDays * 1000;
    onUpdateCredits(credits + bonus);
    setClaimedStreak(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-red-600">Daily Spin Wheel & Streak Rewards</h2>
            <p className="text-xs text-neutral-500">Claim your daily login bonus and spin for massive free credits.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Streak section */}
        <div className="p-5 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-emerald-600" />
              <strong className="text-sm font-serif font-bold text-[#1F1A17]">Login Streak: Day {streakDays}</strong>
            </div>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-emerald-600/10 text-emerald-700 font-semibold">+{(streakDays * 1000).toLocaleString()} Cr Bonus</span>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <div key={day} className={`flex-1 py-2 rounded-xl text-center text-xs font-mono font-bold ${day <= streakDays ? 'bg-emerald-600 text-white shadow-sm' : 'bg-neutral-200 text-neutral-500'}`}>
                D{day}
              </div>
            ))}
          </div>
          <button
            onClick={handleClaimStreak}
            disabled={claimedStreak}
            className={`w-full py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm transition-all ${claimedStreak ? 'bg-neutral-300 text-neutral-600 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}
          >
            {claimedStreak ? 'Streak Bonus Claimed Today ✓' : `Claim Day ${streakDays} Reward (${(streakDays * 1000).toLocaleString()} Cr)`}
          </button>
        </div>

        {/* Spin Wheel section */}
        <div className="p-6 rounded-2xl border border-emerald-500/30 bg-white text-center space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-base font-serif font-bold text-[#1F1A17]">Daily Fortune Spin Wheel</h3>
            <p className="text-xs text-neutral-500">Spin once every 24 hours to win up to 50,000 Credits.</p>
          </div>

          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-tr from-emerald-600 to-red-600 text-white flex items-center justify-center shadow-xl font-serif text-xl font-bold animate-pulse">
            {rewardWon ? `${rewardWon.toLocaleString()} Cr` : '🎰'}
          </div>

          {rewardWon && (
            <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold animate-in zoom-in duration-150">
              🎉 Congratulations! You won {rewardWon.toLocaleString()} Credits!
            </div>
          )}

          <button
            onClick={handleSpin}
            disabled={spun}
            className={`w-full py-3 text-xs font-semibold tracking-wider uppercase rounded-xl transition-all shadow-md ${spun ? 'bg-neutral-300 text-neutral-600 cursor-not-allowed' : 'bg-red-600 text-white hover:bg-red-700'}`}
          >
            {spun ? 'Spin Cooldown Active (23h 59m)' : 'Spin the Wheel Now!'}
          </button>
        </div>
      </div>
    </div>
  );
};
