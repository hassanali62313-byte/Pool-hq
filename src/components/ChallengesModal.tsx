import React, { useState } from 'react';
import { X, Target, Trophy, CheckCircle2, Sparkles, Gift } from 'lucide-react';

interface ChallengesModalProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const ChallengesModal: React.FC<ChallengesModalProps> = ({ credits, onUpdateCredits, onClose }) => {
  const [challenges, setChallenges] = useState([
    { id: 'c1', title: 'Win 3 Online Matches', progress: 2, target: 3, reward: 15000, claimed: false },
    { id: 'c2', title: 'Pot 10 Solid Balls', progress: 7, target: 10, reward: 10000, claimed: false },
    { id: 'c3', title: 'Achieve a 3x Win Streak', progress: 3, target: 3, reward: 25000, claimed: true },
    { id: 'c4', title: 'Execute a Clean Break Pot', progress: 1, target: 1, reward: 20000, claimed: false },
  ]);

  const handleClaim = (id: string, reward: number) => {
    setChallenges(prev => prev.map(c => c.id === id ? { ...c, claimed: true } : c));
    onUpdateCredits(credits + reward);
    alert(`Successfully claimed reward! +${reward.toLocaleString()} Credits added to your wallet.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-red-600">Daily & Weekly Challenges</h2>
            <p className="text-xs text-neutral-500">Complete bite-sized goals to earn bonus credits and XP.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-emerald-200 hover:bg-emerald-50 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {challenges.map((ch) => {
            const isCompleted = ch.progress >= ch.target;
            return (
              <div key={ch.id} className="p-4 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17]">{ch.title}</h4>
                    <p className="text-[11px] text-neutral-500 font-mono">Progress: {ch.progress} / {ch.target}</p>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-700">+{ch.reward.toLocaleString()} Cr</span>
                </div>

                <div className="w-full h-2 rounded-full bg-emerald-100 overflow-hidden">
                  <div 
                    className="h-full bg-emerald-600 transition-all duration-500" 
                    style={{ width: `${Math.min(100, (ch.progress / ch.target) * 100)}%` }}
                  />
                </div>

                <button
                  onClick={() => handleClaim(ch.id, ch.reward)}
                  disabled={!isCompleted || ch.claimed}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all shadow-sm ${ch.claimed ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed' : isCompleted ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'}`}
                >
                  {ch.claimed ? 'Reward Claimed ✓' : isCompleted ? 'Claim Reward' : 'In Progress'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
