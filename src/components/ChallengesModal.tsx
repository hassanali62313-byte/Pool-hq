import React, { useState } from 'react';
import { DailyChallenge } from '../types';
import { X, CheckCircle2, Coins, Sparkles } from 'lucide-react';
import { soundSystem } from '../utils/audio';

interface ChallengesModalProps {
  challenges: DailyChallenge[];
  onClaimChallenge: (challengeId: string) => void;
  onClose: () => void;
}

export const ChallengesModal: React.FC<ChallengesModalProps> = ({
  challenges,
  onClaimChallenge,
  onClose,
}) => {
  const [claimedNotice, setClaimedNotice] = useState<string | null>(null);

  const handleClaim = (ch: DailyChallenge) => {
    if (ch.claimed || ch.progress < ch.target) return;
    soundSystem.playCoinJingle();
    onClaimChallenge(ch.id);
    setClaimedNotice(`Claimed +${ch.coinReward} Coins and +${ch.xpReward} XP for "${ch.title}"!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-6 sm:p-8 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] shadow-2xl space-y-5 text-[#1F1A17] dark:text-[#F5EFE6] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-red-200 dark:border-[#3A2D28] pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">Daily Quick Challenges</h2>
            <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">Complete live match goals to earn bonus coins and XP.</p>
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

        {claimedNotice && (
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>{claimedNotice}</span>
          </div>
        )}

        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {challenges.map((ch) => {
            const isCompleted = ch.progress >= ch.target;
            const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));

            return (
              <div key={ch.id} className="p-4 rounded-2xl bg-white dark:bg-[#0F0C0B] border border-red-200/80 dark:border-[#3A2D28] space-y-2.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6]">{ch.title}</h4>
                    <p className="text-[11px] text-neutral-500 dark:text-[#B8A89A] font-mono tabular-nums">
                      Progress: {Math.min(ch.progress, ch.target)} / {ch.target}
                    </p>
                  </div>
                  <div className="text-right text-xs font-mono font-bold tabular-nums">
                    <div className="text-amber-700 dark:text-amber-400 flex items-center justify-end gap-1">
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                      +{ch.coinReward}
                    </div>
                    <div className="text-[#9E1B24] dark:text-[#F0525B] flex items-center justify-end gap-1 text-[11px]">
                      <Sparkles className="w-3 h-3" />
                      +{ch.xpReward} XP
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-[#FDF8F2] dark:bg-[#191412] border border-red-100 dark:border-[#3A2D28] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#9E1B24] to-amber-500 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleClaim(ch)}
                  disabled={!isCompleted || ch.claimed}
                  className={`w-full py-2 rounded-xl text-xs font-bold uppercase tracking-wider ${
                    ch.claimed || !isCompleted
                      ? 'btn-emboss-disabled'
                      : 'btn-emboss-crimson'
                  }`}
                >
                  {ch.claimed ? 'Claimed ✓' : isCompleted ? 'Claim Reward' : 'In Progress'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
