import React, { useState } from 'react';
import { AdminConfig } from '../types';
import { soundSystem } from '../utils/audio';
import { X, Trophy, Coins } from 'lucide-react';

interface DailyRewardModalProps {
  credits: number;
  adminConfig: AdminConfig;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  credits,
  adminConfig,
  onUpdateCredits,
  onClose,
}) => {
  const [spun, setSpun] = useState(false);
  const [rewardWon, setRewardWon] = useState<number | null>(null);
  const [streakDays] = useState(3);
  const [claimedStreak, setClaimedStreak] = useState(false);

  const handleSpin = () => {
    if (spun) return;
    const maxReward = Math.max(500, adminConfig.dailySpinMax || 5000);
    const tiers = [
      Math.round(maxReward * 0.1),
      Math.round(maxReward * 0.25),
      Math.round(maxReward * 0.4),
      Math.round(maxReward * 0.65),
      maxReward,
    ];
    const won = tiers[Math.floor(Math.random() * tiers.length)];
    soundSystem.playCoinJingle();
    setRewardWon(won);
    setSpun(true);
    onUpdateCredits(credits + won);
  };

  const handleClaimStreak = () => {
    if (claimedStreak) return;
    const bonus = streakDays * (adminConfig.streakBonusPerDay || 250);
    soundSystem.playCoinJingle();
    onUpdateCredits(credits + bonus);
    setClaimedStreak(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-6 sm:p-8 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-red-200 dark:border-[#3A2D28] pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">Daily Spin & Streak Rewards</h2>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">Claim your daily streak coins and spin for up to {(adminConfig.dailySpinMax || 5000).toLocaleString()} Coins.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Streak Section */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200/80 dark:border-[#3A2D28] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <strong className="text-sm font-serif font-bold">Daily Streak: Day {streakDays}</strong>
            </div>
            <span className="text-xs font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
              +{(streakDays * (adminConfig.streakBonusPerDay || 250)).toLocaleString()} Coins
            </span>
          </div>

          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <div
                key={day}
                className={`flex-1 py-2 rounded-xl text-center text-xs font-mono font-bold ${
                  day <= streakDays ? 'bg-[#9E1B24] text-white' : 'bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28] text-neutral-500 dark:text-[#B8A89A]'
                }`}
              >
                D{day}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleClaimStreak}
            disabled={claimedStreak}
            className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider ${
              claimedStreak ? 'btn-emboss-disabled' : 'btn-emboss-crimson'
            }`}
          >
            {claimedStreak ? 'Streak Bonus Claimed ✓' : `Claim Day ${streakDays} Coins`}
          </button>
        </div>

        {/* Spin Section */}
        <div className="p-5 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#0F0C0B] text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-[#9E1B24] to-amber-500 text-white flex items-center justify-center shadow-lg font-mono text-sm font-bold">
            {rewardWon ? `+${rewardWon}` : <Coins className="w-8 h-8" />}
          </div>

          {rewardWon && (
            <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs font-bold">
              Won +{rewardWon.toLocaleString()} Coins! Added to your balance.
            </div>
          )}

          <button
            type="button"
            onClick={handleSpin}
            disabled={spun}
            className={`w-full py-3 text-xs font-bold tracking-wider uppercase rounded-xl ${
              spun ? 'btn-emboss-disabled' : 'btn-emboss-gold'
            }`}
          >
            {spun ? 'Spun Today ✓' : 'Spin Daily Wheel'}
          </button>
        </div>
      </div>
    </div>
  );
};
